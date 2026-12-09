//go:build bundle && cgo

#import <UIKit/UIKit.h>
#import <WebKit/WebKit.h>
#import <Security/Security.h>
#import <dispatch/dispatch.h>
#import <objc/runtime.h>

// Wails v3.0.0 uses this controller as its WKNavigationDelegate.
@interface WailsViewController : UIViewController <WKNavigationDelegate>
@end

static NSData *loopbackCertificate;

static void layoutBetterMusicWebView(UIColor *canvas) {
    // Wails gives the status bar its own region. Let the page paint behind it
    // and use viewport-fit=cover and CSS safe-area insets for control spacing.
    Method layoutMethod = class_getInstanceMethod(WailsViewController.class, @selector(viewDidLayoutSubviews));
    if (!layoutMethod) return;

    void (*originalLayout)(UIViewController *, SEL) =
        (void (*)(UIViewController *, SEL))method_getImplementation(layoutMethod);
    SEL layoutSelector = @selector(viewDidLayoutSubviews);
    method_setImplementation(layoutMethod, imp_implementationWithBlock(^(UIViewController *controller) {
        originalLayout(controller, layoutSelector);
        for (UIView *view in controller.view.subviews) {
            if (![view isKindOfClass:WKWebView.class]) continue;
            WKWebView *webView = (WKWebView *)view;
            CGRect frame = webView.frame;
            frame.size.height = CGRectGetMaxY(frame);
            frame.origin.y = 0;
            webView.frame = frame;
            if (@available(iOS 15.0, *)) {
                if (![webView.underPageBackgroundColor isEqual:canvas]) {
                    webView.underPageBackgroundColor = canvas;
                }
            }
#if defined(__IPHONE_26_0) && __IPHONE_OS_VERSION_MAX_ALLOWED >= __IPHONE_26_0
            if (@available(iOS 26.0, *)) {
                webView.scrollView.topEdgeEffect.hidden = YES;
            }
#endif
            break;
        }
    }));
}

void configureBetterMusicWebView(unsigned char red, unsigned char green, unsigned char blue) {
    static dispatch_once_t layoutOnce;
    dispatch_once(&layoutOnce, ^{
        UIColor *canvas = [UIColor colorWithRed:red / 255.0
                                         green:green / 255.0
                                          blue:blue / 255.0
                                         alpha:1.0];
        layoutBetterMusicWebView(canvas);
    });
}

void pinBetterMusicLoopbackCertificate(const void *der, unsigned long length) {
    loopbackCertificate = [[NSData alloc] initWithBytes:der length:length];
}

@implementation WailsViewController (BetterMusicLoopbackTrust)
- (void)webView:(WKWebView *)webView
    didReceiveAuthenticationChallenge:(NSURLAuthenticationChallenge *)challenge
    completionHandler:(void (^)(NSURLSessionAuthChallengeDisposition, NSURLCredential *))complete {
    NSURLProtectionSpace *space = challenge.protectionSpace;
    if (!loopbackCertificate ||
        ![space.authenticationMethod isEqualToString:NSURLAuthenticationMethodServerTrust] ||
        ![space.host isEqualToString:@"localhost"] || space.port != 43179) {
        complete(NSURLSessionAuthChallengePerformDefaultHandling, nil);
        return;
    }

    SecTrustRef trust = space.serverTrust;
    SecCertificateRef leaf = trust ? SecTrustGetCertificateAtIndex(trust, 0) : NULL;
    CFDataRef data = leaf ? SecCertificateCopyData(leaf) : NULL;
    BOOL matches = data && [loopbackCertificate isEqualToData:(__bridge NSData *)data];
    if (data) CFRelease(data);

    if (matches) {
        complete(NSURLSessionAuthChallengeUseCredential, [NSURLCredential credentialForTrust:trust]);
    } else {
        complete(NSURLSessionAuthChallengeCancelAuthenticationChallenge, nil);
    }
}
@end
