<p align="center">
Group and sort photos and videos from the specified folder 📷
</p>

<h1 align="center">
Sortpics
</h1>

Sortpics will create a new "<source>_<timestamp>" folder and
group files inside it by month. All files will be renamed to
their creation date.

## Quick Start

1. Install [Node.js](https://nodejs.org/en/download/package-manager) or [Bun.sh](https://bun.sh/docs/installation).
2. Run `npx sortpics <folder-to-sort>` or `bunx sortpics <folder-to-sort>`.

## Usage

```
Usage: sortpics [options] <source>

Group and sort photos and videos from the <source> folder.

  Sortpics will create a new "<source>_<timestamp>" folder and
	group files inside it by month. All files will be renamed to
	their creation date.

Arguments:
  source    source folder with unsorted photos and videos

Options:
  -v, --version   print version
  -h, --help      print help
	--dry-run       simulate process (do not copy anything)

Examples:
  $ npx sortpics ./my-vacation-pics-from-iphone
```
