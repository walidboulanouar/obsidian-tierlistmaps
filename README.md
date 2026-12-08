# Tierlistmaps for Obsidian

Show tier lists, 2x2 maps, alignment charts and maps of countries from [tierlistmaps.com](https://tierlistmaps.com) inside your notes, and turn a list in a note into a tier list in one command. Free, no account, no API key.

## Embed a map

Put a map link in a `tierlistmaps` code block:

````markdown
```tierlistmaps
https://tierlistmaps.com/m/AbCdEf123456
```
````

The block shows the live map, with links to open it and download the PNG. Add a line `height: 600` for a fixed height. The command **Embed a tierlistmaps link from the clipboard** writes the block for you.

## Make a map from a note

1. Write a list in a note, best first (bullets, numbers or tasks all work). `Name=domain.com` gives an item the site's logo, for example `Linear=linear.app`.
2. Run **Tierlistmaps: Make a tier list from the list in this note** from the command palette (or select some lines first).
3. Pick a kind (tier list, ranked list, 2x2 map, alignment chart, logo wall, starter pack) and a title.

The plugin creates the map on tierlistmaps.com and writes the embed block and the edit link under your cursor. Open the edit link to drag anything and download the PNG.

## Network use and privacy

The plugin talks to tierlistmaps.com only when you run a command (it sends the list lines and the title) or open a note with a `tierlistmaps` block (the embed loads from tierlistmaps.com). Nothing else leaves your vault. Maps are public to anyone with their link and are kept 7 days after their last edit. See the [privacy policy](https://tierlistmaps.com/privacy).

## Install

From Obsidian: **Settings > Community plugins > Browse**, search for Tierlistmaps. Until it is listed, copy `main.js` and `manifest.json` from the latest release into `<vault>/.obsidian/plugins/tierlistmaps/` and enable it.

More: [all integrations](https://tierlistmaps.com/integrations), [skills for AI agents](https://tierlistmaps.com/skills). MIT license.
