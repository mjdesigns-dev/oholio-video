# Oholio Video: Setup Guide

Do these once, in order. Each step ends with a way to check it worked.

1. [Turn on the download page and web version](#1-turn-on-the-download-page-and-web-version)
2. [Wait for the first Mac and Windows build](#2-wait-for-the-first-mac-and-windows-build)
3. [Install on your Mac or Windows computer](#3-install-on-your-mac-or-windows-computer)
4. [Add your Claude API key](#4-add-your-claude-api-key)
4b. [Add your OpenAI key for auto captions](#4b-add-your-openai-key-for-auto-captions)
5. [iPhone and iPad app (TestFlight)](#5-iphone-and-ipad-app-testflight)
6. [Making changes later](#6-making-changes-later)
6b. [Editing tips: drag and drop, tracks, crop](#6b-editing-tips-drag-and-drop-tracks-crop)
7. [If something goes wrong](#7-if-something-goes-wrong)

---

## 1. Turn on the download page and web version

GitHub Pages hosts the download page and a web copy of the editor. It's free.

1. Go to https://github.com/mjdesigns-dev/oholio-video/settings/pages
2. Under **Build and deployment**, find **Source** and choose **GitHub Actions** from the dropdown.
   (Not "Deploy from a branch".) There's nothing else to fill in on that page.
3. Go to https://github.com/mjdesigns-dev/oholio-video/actions, click **Publish website** in the left list,
   then the **Run workflow** button on the right, then the green **Run workflow** button.
4. Wait about a minute until the run shows a green check mark.

**Check it worked:** https://mjdesigns-dev.github.io/oholio-video/ shows the Oholio Video download page, and
https://mjdesigns-dev.github.io/oholio-video/app/ opens the editor.

## 2. Wait for the first Mac and Windows build

The build started by itself when the code was pushed.

1. Go to https://github.com/mjdesigns-dev/oholio-video/actions and click **Build and release** in the left list.
2. The newest run takes about 10 to 15 minutes. It shows a yellow dot while it runs and a green check mark when it's done.

**Check it worked:** https://github.com/mjdesigns-dev/oholio-video/releases shows **Oholio Video 1.0.0** with
`Oholio-Video-Mac.dmg` and `Oholio-Video-Setup.exe` under **Assets**.

*Red X instead?* Click the run, then the red job, and send me a screenshot of the error.

## 3. Install on your Mac or Windows computer

Open https://mjdesigns-dev.github.io/oholio-video/ on the computer.

**On a Mac**
1. Click **Download for Mac**, then open **Oholio-Video-Mac.dmg** from your Downloads.
2. Drag **Oholio Video** onto the **Applications** folder.
3. Open Oholio Video from Applications. When your Mac says it can't verify the app, click **Done**.
4. Open **System Settings**, click **Privacy & Security**, scroll down and click **Open Anyway** next to Oholio Video,
   then enter your Mac password. From then on it opens normally.
   - Says the app is "damaged"? Open **Terminal** (Applications › Utilities), paste
     `xattr -cr "/Applications/Oholio Video.app"`, press Return, and open the app again.

**On Windows**
1. Click **Download for Windows** and open **Oholio-Video-Setup.exe** from your Downloads.
2. If a blue box says **Windows protected your PC**, click **More info**, then **Run anyway**.
3. It installs and opens by itself. Next time, open it from the Start menu or the desktop icon.

**Check it worked:** the dashboard says **Welcome** with the row of video sizes. Click **Settings** (the gear in
the left menu of the dashboard), type your name under **Your name**, and the dashboard greets you by name.

Updates: when a new version is out, a notice appears at the bottom with **Update now**. It installs in a few
seconds and reopens. You can also check from **Settings** on the dashboard › **Updates** › **Check for updates**.

## 4. Add your Claude API key

"Edit with Claude" sends your request and a few still frames to Claude using your own API key. Each edit
usually costs a few cents, billed to that account. You do this once on each computer and phone.

1. Go to https://platform.claude.com and sign in (or create an account; it's separate from your Claude chat plan).
2. Go to https://platform.claude.com/settings/billing and add credits (for example $10). Edits won't work with $0.
3. Go to https://platform.claude.com/settings/keys and click **Create key**. Name it `Oholio Video`, then click
   **Create key** again. Copy the key it shows (it starts with `sk-ant-`). It's only shown once.
4. In Oholio Video, go to the dashboard and click **Settings** (the gear in the left menu; on iPhone, **Settings**
   in the bottom row), paste the key into **Claude API key**, and click **Save key**.

**Check it worked:** under the box it says **Saved. Edit with Claude is ready.** Then open **Edit with Claude**
(the sparkle button), type `Add a title at the start`, and press the orange arrow. A title appears on the timeline.

*It says Claude didn't accept the key?* Copy it again from step 3 (no spaces before or after) and save it again.
*It says you've hit a limit?* Add credits in step 2.

The **Model** menu under the key lets you choose Sonnet 5.5 (recommended), Opus 5.5 (smartest, slower, costs
more) or Haiku 5.5 (fastest, cheapest).

## 4b. Add your OpenAI key for auto captions

Auto captions listen to your video with OpenAI's speech-to-text and write captions timed to every word. You can
use the same OpenAI key as Oholio Design, or make a new one.

1. Go to https://platform.openai.com/api-keys, sign in, click **Create new secret key**, name it `Oholio Video`,
   and copy the key (it starts with `sk-`).
2. In Oholio Video, open **Settings** on the dashboard, paste it into **OpenAI API key** under **Auto captions**,
   and click **Save key**.

**Check it worked:** it says **Saved. Auto captions are ready.** Then open a video, click **Captions** in the left
menu, and click **Generate captions**. Captions appear on the Text track in a minute or two (longer for long
videos). Pick a look under **Caption style**: Simple, Boxed, Bold outline, Highlight word, Word box, One word,
Word by word, Subtitle bar or Elegant. **Position**, **Size**, **Words at once**, **Highlight colour** and
**All caps** change every caption at once.

Tip: type church names and other tricky words under **Names and words to spell right** before generating.
After captions are made, Edit with Claude can also cut by what's said ("keep the part about grace").

## 5. iPhone and iPad app (TestFlight)

This is the same editor packaged as a real Apple app, installed through **TestFlight** on your own devices. It's
never listed publicly on the App Store. You already have the Apple Developer account from Oholio Calendar, so
this uses the same steps with a new app ID.

*Want it on your phone right now?* In Safari on the iPhone, open https://mjdesigns-dev.github.io/oholio-video/app/,
tap the **Share** button, then **Add to Home Screen**, then **Add**. It works like an app while TestFlight is set up.

### 5a. Register the app's ID

1. Go to https://developer.apple.com/account/resources/identifiers/list and click the blue **+**.
2. Choose **App IDs**, **Continue**, then **App**, **Continue**.
3. **Description:** `Oholio Video`. **Bundle ID:** choose **Explicit** and type `media.mjdesigns.oholio.video`.
4. Don't tick any capabilities. Click **Continue**, then **Register**.

**Check it worked:** `media.mjdesigns.oholio.video` is in the Identifiers list.

### 5b. Create the app in App Store Connect

1. Go to https://appstoreconnect.apple.com, click **Apps**, then the **+** button, then **New App**.
2. **Platforms:** tick **iOS**. **Name:** `Oholio Video` (if Apple says it's taken, try `Oholio Video by MJ`; the
   name on your home screen stays "Oholio Video"). **Primary Language:** English (U.S.). **Bundle ID:** pick
   `media.mjdesigns.oholio.video`. **SKU:** `oholio-video`. **User Access:** Full Access.
3. Click **Create**.

**Check it worked:** Oholio Video is in your Apps list.

### 5c. Get the project onto your Mac (one time)

You already have Xcode and Node.js from Oholio Calendar. If not, install **Xcode** from the Mac App Store and the
**LTS** installer from https://nodejs.org first.

1. In Xcode, choose **Integrate › Clone…** (or **Source Control › Clone…**), pick **mjdesigns-dev/oholio-video**,
   and save it in **Documents › Projects**.
2. Open **Terminal** and paste these lines one at a time, pressing Return after each:

   ```
   cd ~/Documents/Projects/oholio-video
   npm install
   npx cap sync ios
   ```

3. In Finder, open `oholio-video › ios › App` and double-click **App.xcodeproj**.

**Check it worked:** Xcode opens the project, and after a minute the left sidebar shows **Package Dependencies**
with **CapApp-SPM** and **capacitor-swift-pm** (no red errors).

### 5d. Sign the app with your account

1. In Xcode's left sidebar click the blue **App** icon at the top, then the **App** target, then the
   **Signing & Capabilities** tab.
2. Tick **Automatically manage signing**. **Team:** pick your name (not "Personal Team").
3. Check that **Bundle Identifier** says `media.mjdesigns.oholio.video`.

**Check it worked:** no red errors under Signing.

### 5e. Automatic builds with Xcode Cloud (so I can update the app from here)

1. In Xcode, press **Command + 9** to open the Report navigator, click **Cloud** at the top of that sidebar, then
   **Get Started**. Pick **App** and click **Next**.
2. When it asks for access to your source code, click **Grant Access**, approve the **Xcode Cloud** app for the
   `oholio-video` repository in your browser, then come back to Xcode.
3. Click **Edit Workflow** before finishing:
   - **Start Conditions:** select **Branch Changes**, set the branch to `main`, and under **Files and Folders**
     choose **Start a build if any files change in…** and add the folders `app` and `ios` and the file
     `capacitor.config.json`.
   - Click the small **⊕** next to **Start Conditions** and add **On a Schedule**: **Weekly**. This keeps the
     TestFlight copy from expiring (TestFlight builds expire after 90 days).
   - **Actions:** click **+ › Archive**, platform **iOS**, and set **Deployment Preparation** to
     **TestFlight (Internal Testing Only)**.
   - **Post-Actions:** click **+ › TestFlight Internal Testing**, then click **+** and create a group named `Me`.
4. Click **Save**, **Next**, **Complete**, then **Start Build** (branch `main`).

**Check it worked:** in App Store Connect › Oholio Video › **Xcode Cloud**, the build turns green in about
10–15 minutes, and the build appears under **TestFlight**.

*No Xcode Cloud?* In Xcode choose **Any iOS Device (arm64)** at the top, then **Product › Archive**, then
**Distribute App › TestFlight Internal Only › Distribute**. Increase **Build** on the **General** tab by 1 each time.

### 5f. Install on your iPhone and iPad

1. In App Store Connect › Oholio Video › **TestFlight** › the **Me** group, click **+** next to Testers and add
   yourself. Turn on **Automatic Distribution**.
2. On your iPhone, open **TestFlight** (you have it from Oholio Calendar). Oholio Video appears there; tap **Install**.
3. Tap **Oholio Video** in TestFlight and make sure **Automatic Updates** is on.
4. Open Oholio Video, tap **Settings** in the bottom row of the dashboard, and paste your Claude and OpenAI keys (steps 4 and 4b).

**Check it worked:** the Oholio Video icon is on your home screen, and tapping + then Import opens your Photos.
To save a finished video, tap **Export**, then **Save or share**, then **Save Video**.

## 6. Making changes later

Ask me in a Claude chat. I change the code in `mjdesigns-dev/oholio-video` and push it:
- the web version updates in about a minute,
- if I bump the version, Mac and Windows copies show an Update notice after about 15 minutes,
- the iPhone app rebuilds in Xcode Cloud and TestFlight installs it automatically.

## 6b. Editing tips: drag and drop, tracks, crop

Nothing to set up here — these are how the new editing tools work.

**Drag and drop.** Open a panel on the left (Media, Text, Audio, Effects or Elements). On a computer, press on
an item and drag it. On a phone, press and hold the item for about half a second until the panel slides away,
then drag. Drop it:
- **on the video** to lay it on top right where you let go (a clip becomes picture in picture),
- **on a track** in the timeline to place it at that time — an orange line shows where it will land,
- **on "Drop here for a new track"** (under the last track) to give it a track of its own.
Looks and transitions go **on a clip** in the Video track. Files dragged from your computer onto a track land
there too. Tapping an item still adds it at the playhead.

**Tracks.** Click **Add track** under the track names (on a phone, the **+**) and pick Overlay track or Audio
track. Tracks higher in the list show in front. Click a track's icon for Hide/Show, Mute, Move up or down,
Add a track above, or Delete track. Drag a clip up or down to move it to another track; dragging a clip from
Video up to an overlay track puts it on top of the main video (B-roll), and dragging it back puts it in the
main video.

**Move and crop the video.** Click the video in the preview to select it, then drag to move it inside the
frame — the hidden parts show faintly while you drag, and it snaps to the edges and centre. Drag a white
corner, scroll, or pinch to zoom it. To crop, click **Crop video** (in Transform on the right, or **Crop** in
the phone's bottom bar), or double-click the video. Drag the white handles or the box, pick a shape (Free,
Original, Fill frame, 9:16, 1:1, 4:5, 16:9), then click **Done**. **Remove crop** undoes it.

**Check it worked:** drag a text style onto the video — it appears where you dropped it and gets its own
track if something else is already showing at that time.

## 7. If something goes wrong

- **A video shows "Offline" or Relink on the computer:** the file was moved or renamed. Open **Media** and tap
  it to pick the file again.
- **Export says it can't record MP4:** choose **WebM** in the export window, or update Windows/macOS.
- **The download page shows a 404:** step 1 isn't finished; run **Publish website** again.
- **Exports pause when the window is hidden:** keep Oholio Video open on screen while it exports; it plays the
  video through once to record it.
