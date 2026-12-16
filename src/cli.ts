#!/usr/bin/env node
import { parseArgs } from 'node:util'
import pkg from '../package.json' with { type: 'json' }
import { sortPics } from './sortpics'
import { log } from './utils'

const getArgs = () => {
	let args: ReturnType<typeof parseArgs>

	try {
		args = parseArgs({
			options: {
				version: {
					type: 'boolean',
					short: 'v',
				},
				help: {
					type: 'boolean',
					short: 'h',
				},
				'dry-run': {
					type: 'boolean',
					default: false,
				},
				'group-by-months': {
					type: 'boolean',
					short: 'm',
					default: false,
				},
			},
			strict: true,
			allowPositionals: true,
			args: process.argv,
		})
	} catch (error) {
		const message =
			(error as Error)?.message?.split('.')?.[0] || 'Unknown option'
		log(message, { type: 'error' })
		process.exit(1)
	}

	const { values, positionals } = args
	const isEnoughArgs = positionals.length >= 3
	const source = isEnoughArgs ? positionals.pop() : undefined

	const version = Boolean(values.version)
	const help = Boolean(values.help)
	const dryRun = Boolean(values['dry-run'])
	const groupByMonth = Boolean(values['group-by-months'])

	return {
		version,
		help,
		dryRun,
		source,
		groupByMonth,
	}
}

const printHelp = () => {
	const help = `Usage: sortpics [options] <source>

Group and sort media files by creation date from the <source> folder.

  Sortpics will create a new "<source>_<timestamp>" folder and
  group files inside it by month. All files will be renamed to
  their creation date.

Arguments:
  source    source folder with unsorted photos and videos

Options:
  -v, --version      print version
  -h, --help         print help
  --dry-run          simulate process (do not copy anything)
  --group-by-months  group files by month (default by day)

Examples:
  $ npx sortpics ./my-vacation-pics-from-iphone
`
	console.log(help)
}

const main = async () => {
	const { version, help, source, dryRun, groupByMonth } = getArgs()

	if (version) {
		console.log(`sortpics ${pkg.version}`)
		process.exit(0)
	}

	if (help) {
		printHelp()
		process.exit(0)
	}

	if (!source) {
		printHelp()
		process.exit(1)
	}

	await sortPics({ source, dryRun, groupByMonth })
}

main()
