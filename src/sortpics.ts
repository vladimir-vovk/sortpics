import { existsSync, mkdirSync, statSync } from 'node:fs'
import { readdir } from 'node:fs/promises'
import { basename, dirname, join, resolve } from 'node:path'
import { bold, yellow } from 'ansis'
import { ProgressBar } from './progress-bar'
import { Spinner } from './spinner'
import type { Args } from './types'
import {
	cp,
	getCreatedDate,
	getDate,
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

type ReadDir = {
	dir: string
	spinner: Spinner
	groups: Groups
	groupByMonth: boolean
}

const readDir = async ({ dir, spinner, groups, groupByMonth }: ReadDir) => {
	let total = 0
	const ignoreFiles = ['.DS_Store']
	const files = await readdir(dir)

	for (const filename of files) {
		if (ignoreFiles.includes(filename)) {
			continue
		}

		total++
		if (total % 50 === 0) {
			spinner.update(`Reading files ${bold(total)}...`)
		}

		const path = join(dir, filename)

		if (statSync(path).isDirectory()) {
			total += await readDir({ dir: path, spinner, groups, groupByMonth })
		} else {
			const date = await getCreatedDate(path)
			const group = groupByMonth ? getYearMonth(date) : getDate(date)

			if (!groups[group]) {
				groups[group] = []
			}

			groups[group].push({ date, path })
		}
	}

	return total
}

type Groups = {
	[group: string]: Array<{
		date: string
		path: string
	}>
}

type SortPicsArgs = Pick<Args, 'source' | 'dryRun' | 'groupByMonth'>

export const sortPics = async ({
	source,
	dryRun,
	groupByMonth,
}: SortPicsArgs) => {
	process.on('SIGINT', () => {
		// enable cursor
		process.stdout.write('\x1B[?25h')
		process.stdout.write('\n')
		log('Interrupted by the user', { type: 'error' })
		process.exit(1)
	})

	const sourcePath = resolve(source)
	const isSourceExists = existsSync(sourcePath)
	const isSourceDir = isSourceExists && statSync(sourcePath).isDirectory()

	if (!isSourceExists || !isSourceDir) {
		log(`"${sourcePath}" folder not found`, { type: 'error' })
		process.exit(1)
	}

	const dest = getDestPath({ sourcePath, dryRun })

	// { '2026-01': [{date, path}, ...], '2026-02': [{date, path}, ...], ... }
	const groups: Groups = {}

	const spinner = new Spinner('Reading files ...')
	spinner.start()

	const total = await readDir({
		dir: sourcePath,
		spinner,
		groups,
		groupByMonth,
	})
	spinner.stop()

	let i = 0
	const bar = new ProgressBar({ prefix: 'Copying files' })
	if (!dryRun) {
		bar.start()
	}

	for (const groupName in groups) {
		const isSingleFile = groups[groupName]?.length === 1

		if (isSingleFile) {
			const { path, date } = groups[groupName]?.[0] ?? {}
			if (path && date) {
				await cp({ path, dest, date, dryRun, index: -1 })
			}
		} else {
			const groupDest = join(dest, groupName)
			await mkdir({ path: groupDest, dryRun })

			const sortedFiles = groups[groupName]?.sort((a, b) =>
				a.date > b.date ? 1 : -1,
			)

			for (let index = 0; index < (sortedFiles?.length ?? 0); index++) {
				i++
				if (!dryRun) {
					bar.set((i / total) * 100)
				}

				const { path, date } = sortedFiles?.[index] ?? {}
				if (path && date) {
					await cp({ path, dest: groupDest, date, dryRun, index })
				}
			}
		}
	}

	bar.stop({ clear: true })
	log(`${bold(total)} files sorted → ${yellow(dest)}`, { type: 'success' })
	log('')
}
