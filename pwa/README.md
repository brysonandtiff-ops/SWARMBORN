# SWARMBORN standalone PWA candidate

Work order SWARMBORN-PWA-20261130. Executor: ChatGPT with authorised GitHub connector. Baseline 8101dfc18afc505171a86b0afca7475c32529045. Original SWARMBORN.html is unchanged. The copy in pwa/index.html only changes dependency locations and adds manifest, launcher icon and service-worker registration. Game logic, 3D model code, UI and save schema remain unchanged. New proposed icon uses existing amber and dark-olive palette; not an owner-approved brand lock.

## Phone test (no live deployment)
1. In the original preview, Settings > Back up. Keep the resulting code private.
2. Download this candidate branch as a ZIP from GitHub. Extract to a NEW folder.
3. Serve the extracted pwa/ directory over HTTPS or a localhost server (for example, with existing Termux Python: python -m http.server 8765 --bind 127.0.0.1 --directory pwa).
4. Open http://localhost:8765/index.html in Android Chrome. Allow initial assets to load. Use Chrome's Install app or Add to Home screen if offered.
5. Check the icon, standalone launch, 3D arena, all tabs, a battle, and test save reload. Only restore your real backup after checking the fresh build. Keep the original save.
6. Close/reopen after going offline. Confirm 3D and fonts still render and progress persists. If not, HOLD; do not erase browser data.

Three.js r128 MIT source and Chakra Petch/Barlow SIL OFL font files are bundled locally with licence notices, source blobs recorded in pwa/dependencies.json. Cache installation is all-or-nothing for 15 runtime assets, and activation is not forced over an open game. No account, remote sync, APK, live deployment, device install, or independent release certification.

## Evidence / gate
Local exact candidate HTML: 12/12 engine tests including 81 matchups. SW source: 6/6 mocked service-worker API assertions; not a real offline browser test. Browser HTTP navigation blocked by environment. Real service-worker registration, actual WebGL, offline reload, persistence, phone install, performance and controller checks remain HOLD. No claims of full readiness. Rollback: close this draft; main original remains unchanged.
