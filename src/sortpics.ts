import fs, { existsSync, mkdirSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { bold, yellow } from 'ansis'
import { ProgressBar } from './progress-bar'
import { Spinner } from './spinner'
import type { Args } from './types'
import {
	cp,
	getCreatedDate,
	getTimestamp,
	getYearMonth,
	log,
	mkdir,
} from './utils'

type GetDestPathArgs = {
	sourcePath: string
	dryRun: boolean
}

const getDestPath = ({ sourcePath, dryRun }: GetDestPathArgs) => {
	const parent = dirname(sourcePath)
	const name = basename(sourcePath)
	const timestamp = getTimestamp()

	const destPath = join(parent, `${name}_${timestamp}`)

	if (existsSync(destPath)) {
		log(`${destPath} exists`, { type: 'error' })
		process.exit(2)
	}

	try {
		if (dryRun) {
			log(`create dir ${destPath}`, { type: 'dryRun' })
		} else {
			mkdirSync(destPath)
		}
	} catch (error) {
		log(`can't create ${destPath}\n${error}`, { type: 'error' })
		process.exit(2)
	}

	return destPath
}

type Groups = {
	[group: string]: Array<{
		date: string
		path: string
	}>
}

type SortPicsArgs = Pick<Args, 'source' | 'dryRun'>

export const sortPics = async ({ source, dryRun }: SortPicsArgs) => {
	process.on('SIGINT', () => {
		// enable cursor
		process.stdout.write('\x1B[?25h')
		process.stdout.write('\n')
		log('Interrupted by the user', { type: 'error' })
		process.exit(1)
	})

	const sourcePath = resolve(source)
	const isSourceExists = existsSync(sourcePath)
	const isSourceDir = isSourceExists && fs.statSync(sourcePath).isDirectory()

	if (!isSourceExists || !isSourceDir) {
		log(`"${sourcePath}" folder not found`, { type: 'error' })
		process.exit(1)
	}

	const dest = getDestPath({ sourcePath, dryRun })
	const files = fs.readdirSync(sourcePath)

	// { '2026-01': [{date, path}, ...], '2026-02': [{date, path}, ...], ... }
	const groups: Groups = {}
	const noDateGroupName = 'no-date'

	const spinner = new Spinner('Reading files ...')
	spinner.start()
	let total = 0

	for (const filename of files) {
		total++
		if (total % 50 === 0) {
			spinner.update(`Reading files ${bold(total)}...`)
		}

		const path = join(sourcePath, filename)
		const date = await getCreatedDate(path)
		const group = date ? getYearMonth(date) : noDateGroupName

		if (!Array.isArray(groups[group])) {
			groups[group] = []
		}

		groups[group].push({ date, path })
	}

	spinner.stop()

	let i = 0
	const bar = new ProgressBar({ prefix: 'Copying files' })
	if (!dryRun) {
		bar.start()
	}

	for (const groupName in groups) {
		const groupDest = join(dest, groupName)
		await mkdir({ path: groupDest, dryRun })

		const filesWithDates =
			groupName === noDateGroupName
				? groups[groupName]
				: groups[groupName]?.sort((a, b) => (a.date > b.date ? 1 : -1))

		for (let index = 0; index < (filesWithDates?.length ?? 0); index++) {
			i++
			if (!dryRun) {
				bar.set((i / total) * 100)
			}

			const { path, date } = filesWithDates?.[index] ?? {}
			if (path && date) {
				await cp({ path, dest: groupDest, date, dryRun, index })
			}
		}
	}

	bar.stop({ clear: true })
	log(`${bold(total)} files sorted → ${yellow(dest)}`, { type: 'success' })
	log('')
}
