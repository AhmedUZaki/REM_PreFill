# REM PreFill

Save a York University REM catalogue number once, then click the toolbar icon to start one enrolment attempt. The default is the **Winter 2027 graduate session**, and you can choose another session in settings.

**Clicking the icon with a saved code can submit an enrolment.** Review the course and timetable before clicking. Use the extension only if York has authorized this kind of automation. [York University advising instructions, page 5](https://myedu.blog.yorku.ca/files/2026/05/GL-BEd-Advising-package.pdf#page=5)

## Install

Use the same folder on **Windows, macOS, and Linux** with Edge or Chrome 121+ or Firefox 127+. On GitHub, choose **Code → Download ZIP**, then extract the archive.

| Browser | Load the extension |
| --- | --- |
| Edge | Open `edge://extensions`, enable **Developer mode**, and choose **Load unpacked**. Select the folder containing `manifest.json`. [Edge instructions](https://learn.microsoft.com/en-us/microsoft-edge/extensions-chromium/getting-started/extension-sideloading) |
| Chrome | Open `chrome://extensions`, enable **Developer mode**, and choose **Load unpacked**. Select the folder containing `manifest.json`. [Chrome instructions](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world#load-unpacked) |
| Firefox | Open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on**, and select `manifest.json`. [Firefox instructions](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/Your_first_WebExtension#installing) |

For an existing Edge or Chrome installation, update the files in the same folder and click **Reload** on the extension. Firefox unloads the temporary add-on when it closes. Permanent installation in standard Firefox requires Mozilla signing.

## Use

1. Pin **REM PreFill** to the toolbar. If you haven't saved a code yet, click the icon to open settings.
2. Enter the six-character catalogue number and pick a **REM session**. Winter 2027 Graduate / Osgoode is selected by default. Opening settings refreshes the list from REM in a background tab. If sign-in is required, use **Switch to REM to sign in** and return to settings once REM shows **Academic Session**. Pick a term and click **Save**. To edit these settings later, right-click the icon and select **Change catalogue number**.
3. When you're ready to attempt enrolment, click the icon once. If REM prompts you to sign in, complete sign-in manually within five minutes.
4. Check **Session Summary** in REM to verify the result.

## What happens after you click

The background tab opened by settings reads only the session labels. It does not start an enrolment attempt. The list also refreshes whenever REM displays the academic session picker during a user-started attempt.

The extension opens REM, verifies the selected session on **Session Summary**, and submits the saved code through **Add A Course**. It clicks **Yes** once if the confirmation page shows the exact saved catalogue number and the expected controls are unambiguous. Unexpected warnings stop the attempt. The known course-change notice is accepted, so check the timetable before starting.

Each click starts at most one attempt. A full course, a denial, or an unexpected screen ends that attempt without a retry.

## Local storage

The catalogue number, session preference, and last list of session labels are saved in the current browser profile. The extension also keeps temporary state for the active attempt. It does not store sign-in credentials.
