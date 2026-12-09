//go:build bundle && cgo

package main

/*
#cgo CFLAGS: -x objective-c -fobjc-arc
void configureBetterMusicWebView(unsigned char red, unsigned char green, unsigned char blue);
void pinBetterMusicLoopbackCertificate(const void *der, unsigned long length);
*/
import "C"

import (
	"unsafe"

	"github.com/wailsapp/wails/v3/pkg/application"
)

func runBundledWindow(app *application.App, options application.WebviewWindowOptions, _ string, certificateDER []byte) error {
	background := options.BackgroundColour
	C.configureBetterMusicWebView(C.uchar(background.Red), C.uchar(background.Green), C.uchar(background.Blue))
	C.pinBetterMusicLoopbackCertificate(unsafe.Pointer(&certificateDER[0]), C.ulong(len(certificateDER)))
	options.URL = bundleOrigin + "/"
	app.Window.NewWithOptions(options)
	return app.Run()
}
