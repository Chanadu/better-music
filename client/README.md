# Better Music clients

## Linux

Install the [Wails v3 Linux dependencies](https://wails.io/quick-start/installation/) and run `wails3 doctor`. For the bundled build, install GTK4, WebKitGTK 6.0, and `rsync`, and enable CGO.

Build and launch from the repo root. Replace the example URL with your server’s HTTPS origin.

```sh
just build-client
./client/better-music -bundled -server https://music.example.com
```

The bundled app serves its embedded UI at `https://localhost:43179` and forwards `/api/` to your server. Keep that port available so the webview can reuse the same storage across launches. Sign in online once to load the library. Sync pending changes or export them before switching to another server.

To open a running instance directly in the webview, run `go run . -server https://music.example.com` from `client/`. For local development, start the servers with `just dev` at the repo root, then run `go run .` from `client/`.

### Arch Linux and CachyOS

On x86-64, install `base-devel` and the build dependencies above, then run `just package-client-arch` at the repo root. Install the package with `pacman`.

```sh
sudo pacman -U client/packages/better-music-0.0.1-1-x86_64.pkg.tar.zst
```

The launcher defaults to the project’s Raspberry Pi deployment. Set `BETTER_MUSIC_SERVER` to your server’s HTTPS origin before the first launch.

## iPhone preview

The [iOS preview release](https://github.com/Chanadu/better-music/releases/tag/ios-preview) contains `Better-Music.ipa`. The [iOS build workflow](../.github/workflows/ios-ipa.yml) also uploads it in the `Better-Music-iOS` artifact.

Connect LocalDevVPN and import the IPA into SideStore. When installation finishes, disconnect the VPN. The preview connects to the project’s Raspberry Pi deployment. Sign in online to load your library. If you’re upgrading from the hosted IPA, sync pending edits before upgrading because the bundled client uses separate webview storage.

To update from an iOS Shortcut, connect LocalDevVPN, wait five seconds, then open this URL. Complete the installation in SideStore.

```text
sidestore://install?url=https%3A%2F%2Fgithub.com%2FChanadu%2Fbetter-music%2Freleases%2Fdownload%2Fios-preview%2FBetter-Music.ipa
```
