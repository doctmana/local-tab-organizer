# Local Tab Organizer

A Chrome extension I built to make my open tabs easier to manage. It runs on device and uses Chrome's native tab groups. This is an early prototype, not a Chrome Web Store release.

![Grouping preview with sample data](docs/images/group-preview.png)

## Try it

1. Download this repository using **Code → Download ZIP**, then extract it. Alternatively, download an extension ZIP from Releases if one is available.
2. Open `chrome://extensions` in Chrome 127 or later.
3. Enable **Developer mode**, then select **Load unpacked**.
4. Choose the extracted folder containing `manifest.json`.
5. Open the extension from the toolbar. Choose **English** or **中文** in the panel.
6. Click **Group tabs**, review the suggestions, then click **Apply groups**.

There is no build step, account requirement, or backend. A store installation link is not available yet. Installing a downloaded ZIP does not enable automatic updates; download updates and reload the extension manually.

## What it does

- Groups tabs in the current window by website or brand; topic grouping is a separate option.
- Connects pages across websites using explicit project rules. Qoder has a built-in example rule; this is not general semantic recognition.
- Puts single tabs from smaller sites into **Miscellaneous**, unless a saved rule overrides that choice.
- Sorts larger groups first and Miscellaneous last.
- Previews group colors and members, with manual selection and reassignment.
- Keeps locked groups out of the organizing list.
- Saves website-to-group choices only when you select **Remember these choices** and apply them.
- Stores one undo snapshot for grouping operations.

Default shortcuts: **Alt/Option + Shift + T** opens the panel; **Alt/Option + Shift + G** opens a grouping preview. Check conflicts at `chrome://extensions/shortcuts`.

## Privacy

Tab titles and URLs are read to suggest groups. Rules, settings, locks and the latest undo snapshot are stored in `chrome.storage.local` on your device. No page body text is read. The current version has no analytics, external AI calls, account system or remote server. It runs when invoked, without continuous tab monitoring.

Permissions:

| Permission | Purpose |
| --- | --- |
| `tabs` | Read open tab titles, URLs and current grouping state |
| `tabGroups` | Name, color and arrange native groups |
| `storage` | Save local settings, rules and undo state |

The images in this README use public sample data in an isolated demonstration. They do not contain personal browser tabs. Browser calls in that demonstration were simulated; screenshots alone do not verify native Chrome behavior.

## Known limitations

- Only HTTP/HTTPS tabs in the current window are organized. Pinned and internal tabs are skipped.
- Rules and title matching are heuristics; review suggestions before applying.
- Undo restores grouping, names and colors where possible, but not closed tabs or the original tab order. Subsequent manual changes may be overwritten.
- Chrome grouping is not transactional. An operation may partially finish; use undo if needed.
- Editing a group name or color separately is not included in the grouping undo snapshot.
- Rule editing currently requires deleting and recreating a rule.
- No general cross-site semantic analysis, AI integration, multi-window organizing or sync is implemented.
- Real-browser regression testing and 30/50/100-tab performance measurements are still needed before a store release.

## Development

Use Node.js 22 or later for development. There are no npm dependencies.

```sh
npm test
npm run package
```

The tests use simulated Chrome interfaces. To test real behavior, load the project in Chrome and exercise grouping, locks, undo, shortcuts, language switching and tabs closing during a preview.

Packaging requires the `zip` command (included with macOS and available on Linux). It creates `dist/local-tab-organizer-0.1.0.zip` using an explicit file allowlist. Tests, screenshots, local files and internal planning documents are excluded. This archive is for testing; store artwork and submission materials are still missing.

## Feedback

Please describe the task you were doing, what you expected, and what happened. Useful cases include research, job hunting, product comparisons and work across several websites. Remove private URLs, account details and personal tab titles from reports.

Report feedback through [GitHub Issues](https://github.com/doctmana/local-tab-organizer/issues).

## License

Released under the [MIT License](LICENSE).
