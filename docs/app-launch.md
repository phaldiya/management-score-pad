# App launch progress

Goal: publish Score Pad on the App Store and Google Play, and keep the website running from the same code.

The plan is to wrap the current web app with [Capacitor](https://capacitorjs.com/docs/ios). iPhone goes first, because Google asks new personal accounts for a two-week test before launch. The tasks below come from a review on December 26, 2026.

| Stage                                                         | Done    | Status                 |
| ------------------------------------------------------------- | ------- | ---------------------- |
| [1. Must fix before submitting](#1-must-fix-before-submitting) | 2 of 6  | In progress            |
| [2. Protect people&#39;s games](#2-protect-peoples-games)      | 2 of 5  | In progress            |
| [3. Make it feel like an app](#3-make-it-feel-like-an-app)     | 8 of 8  | Done (1.18.0)          |
| [4. Launch](#4-launch)                                         | 0 of 11 | Not started            |

When a task is finished, tick it, add the commit or version next to it, and update this table.

## 1. Must fix before submitting

These could get the app rejected, or would break inside it.

- [X] **Show the game mode switch openly.** A button in the header shows the current mode and switches it during a game. The secret taps are gone, because Apple bans hidden features (rule 2.5.19) (1.20.0).
- [ ] **Give share links a fixed web address.** Links use the current page address, which would be wrong inside an app.
  - Done when: every shared link and QR code starts with the public website address.
- [X] **Make PDF export work on phones.** Export PDF in the menu creates a real PDF file. Phones open the share sheet and computers download it (not released yet).
- [ ] **Clear the artwork rights.** The dealer icon came from Flaticon, and the Croodles avatars (CC BY 4.0) require credit.
  - Done when: the icon is replaced or its licence is confirmed, and the app has a credits page.
- [ ] **Publish a privacy policy.** Apple requires a link in the app and in the store listing (rule 5.1.1).
  - Done when: the policy is online and linked from the app.
- [ ] **Offer more than the website.** Apple rejects apps that are only a repackaged website (rule 4.2).
  - Done when: the first app version includes the native features in stage 3.

## 2. Protect people's games

These also help everyone using the website today.

- [ ] **Keep saved games safe.** Safari can delete them after 7 days of use without a visit to the site.
  - Done when: the app uses proper device storage, and games can be backed up and restored.
- [ ] **Warn when a save fails.** Today nothing is shown.
  - Done when: the player sees a clear message.
- [X] **Allow fixing an earlier round.** Open any finished play from the scoreboard and choose Edit to correct its bids or results. Every total updates, and so does the game history (1.19.0).
- [ ] **Keep every round in the game history.** It only stores the final scores.
  - Done when: a finished game can be opened with its full scoreboard.
- [X] **Use one player limit.** It is 9 on both screens (1.19.0).

## 3. Make it feel like an app

Finished on December 26, 2026, and released in 1.18.0. Everything adapts to the screen size, rotation and touch or mouse.

- [X] **Bigger buttons.** Every button players use is at least 44×44 on touch screens. Deleting the last play moved into its details popup on touch screens, because the scoreboard cell is too small for two targets.
- [X] **Show all 6 players in portrait.** They fit from 375 pixels wide. Narrower phones, and games with more than 6 players, can scroll sideways.
- [X] **Stop the zoom on bid boxes.** Text fields use 16px text on touch screens.
- [X] **Keep the screen awake** during a game. It stops when the game ends.
- [X] **Use the phone's share sheet and vibration.** The final result opens the share sheet on phones and still downloads on computers. Vibration works on Android only, because Safari doesn't offer it. The iPhone part is in stage 4.
- [X] **Add dark mode.** It follows the device setting.
- [X] **Hide the keyboard shortcuts button** on touch screens. The other header buttons now share one menu with labels (1.20.0).
- [X] **Allow player names longer than 8 letters.** The limit is now 16.

## 4. Launch

- [ ] **Choose the store name.** Similar apps use "Judgement", "Kachuful" or "Oh Hell". Apple allows up to 30 characters.
- [ ] **Make the store icons.** The App Store needs 1024×1024 with no transparency, and Android needs space around the edges.
- [ ] **Open the developer accounts.** Apple costs $99 a year, and Google costs $25 once.
- [ ] **Install the build tools:** Xcode 27 and Android Studio.
- [ ] **Wrap the app with Capacitor** and run it on an iPhone.
- [ ] **Add vibration on iPhone** with Capacitor's Haptics plugin.
- [ ] **Test with friends through TestFlight.**
- [ ] **Write the store listing:** screenshots, description, age rating and review notes.
- [ ] **Submit to the App Store.**
- [ ] **Run Google's closed test:** 12 testers for 14 days in a row, for personal accounts created after November 13, 2023.
- [ ] **Submit to Google Play.**

## Decisions needed

- [X] What is the player limit? 9.
- [ ] What is the app called in the stores?
- [ ] Is the app free or paid?
- [ ] Is the Google account personal or for an organisation?
- [ ] Does the code stay open under the MIT licence? The README says MIT, but there is no `LICENSE` file.

## Already working

- The app reopens offline once it has loaded.
- The review found no analytics or tracking code.
- Popups keep Close and the main buttons on screen when the phone is sideways (1.17.1).
- The setup page scrolls to Start Game when the phone is sideways. Before, the button was cut off (1.18.0).
- Share links are much shorter: 196 characters for a 6-player game, down from 1,208. That game now gets a QR code too (1.17.1).

## Sources

- [Apple review guidelines](https://developer.apple.com/app-store/review/guidelines/)
- [Apple Developer Program fee](https://developer.apple.com/programs/whats-included/)
- [Google Play testing rule](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en)
- [Google Play registration fee](https://support.google.com/googleplay/android-developer/answer/6112435?hl=en)
- [Safari storage limits](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/)
