# Sortpics 📷

Group and sort media files by creation date.

[Organize Your Media Files by Creation Date](https://vladimir.vovk.in/blog/sort-and-organize-your-media-files-by-creation-date/)

<img src="./usage.gif" width="800"></img>

## Quick Start

1. Install [Node.js](https://nodejs.org/en/download/package-manager) or [Bun.sh](https://bun.sh/docs/installation).
2. Run `npx sortpics <folder-to-sort>` or `bunx sortpics <folder-to-sort>`.

## Usage

```
Usage: sortpics [options] <source>

Group and sort media files by creation date from the <source> folder.

  Sortpics will create a new "<source>_<timestamp>" folder and
  group files inside it by the creation date. 

Arguments:
  source    source folder with unsorted photos and videos

Options:
  -v, --version      print version
  -h, --help         print help
  --dry-run          simulate process (do not copy anything)
  --group-by-month   group files by month (default by day)

Examples:
  $ npx sortpics ./my-vacation-pics-from-iphone
```
