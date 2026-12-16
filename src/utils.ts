import { existsSync, statSync } from 'node:fs'
import { copyFile, mkdir as mkdirNode } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { exiftool, type Tags } from 'exiftool-vendored'

// biome-ignore lint/suspicious/noExplicitAny: the array could contain anything
export const random = (array: (string | number | any)[]) => {
	const i = Math.floor(Math.random() * array.length)
	return array[i]
}

export const happyEmoji = () => {
	const emojies = ['🎉', '🥳', '✅', '🚀', '🌟', '😻']
	return random(emojies)
}

export const errorEmoji = () => {
	const emojies = [
		'🛑',
		'⛔',
		'🦆',
		'💔',
		'💥',
		'🐷',
		'🦨',
		'🐞',
		'💣',
		'⚠️',
		'🥲',
		'😭',
		'😵',
		'🤕',
		'🚫',
		'❌',
		'😬',
	]
	return random(emojies)
}

export const clearLine = (stream: typeof process.stdout) => {
	// erase the entire line and move the cursor to column 0
	stream.write('\x1B[2K\x1B[0G')
}

export const cursorTo = (stream: typeof process.stdout) => {
	// move the cursor to column 0
	stream.write('\x1B[0G')
}

type LogOptions = {
	type: 'dryRun' | 'error' | 'success' | 'info' | 'debug' | 'raw'
}

export const log = (message?: string, options?: LogOptions) => {
	const { type } = options ?? { type: 'raw' }

	if (type === 'error') {
		const emoji = errorEmoji()
		console.error(`  ${emoji} Error: ${message}`)
	} else if (type === 'success') {
		const emoji = happyEmoji()
		console.log(` ${emoji} ${message}`)
	} else if (type === 'dryRun') {
		console.log(`  * [dry run] ${message}`)
	} else if (type === 'info') {
		console.log(`  > ${message}`)
	} else if (type === 'debug') {
		console.log(` [debug] ${message}`)
	} else {
		console.log(message)
	}
}

type MkdirArgs = {
	path: string
	dryRun: boolean
}

export const mkdir = async ({ path, dryRun }: MkdirArgs) => {
	if (dryRun) {
		log(`create dir ${path}`, { type: 'dryRun' })
		return
	}

	if (existsSync(path)) {
		return
	}

	try {
		await mkdirNode(path)
	} catch (error) {
		log(`can't create dir ${path}\n${error}`, { type: 'error' })
		process.exit(2)
	}
}

type CpArgs = {
	path: string
	dest: string
	date: string
	dryRun: boolean
	index: number
}

export const cp = async ({ path, dest, date, index, dryRun }: CpArgs) => {
	const originalName = basename(path)
	const extension = originalName.split('.').pop()
	const fileIndex = index === -1 ? '' : `_${index + 1}`
	const filename = date
		? `${getDate(date)}${fileIndex}.${extension}`
		: originalName
	const fullDest = join(dest, filename)

	if (dryRun) {
		log(`copy ${path} -> ${fullDest}`, { type: 'dryRun' })
		return
	}

	try {
		await copyFile(path, fullDest)
	} catch (error) {
		log(`can't copy ${path} -> ${fullDest}\n${error}`, { type: 'error' })
		process.exit(2)
	}
}

export const getTimestamp = () => {
	const d = new Date().toISOString() // '2026-12-11T17:40:13.682Z'
	const [date, time] = d.split('T')
	const [h, m, s] = time?.split('.')?.[0]?.split(':') ?? ['00', '00', '00']

	return `${date}_${h}-${m}-${s}`
}

export const getYearMonth = (date: string) => {
	const [datePart] = date.split('T')
	const [year, month] = datePart?.split('-') ?? []

	return `${year}-${month}`
}

export const getDate = (date: string): string => {
	const [datePart] = date.split('T')

	return datePart ?? 'no-date'
}

export const getImageCreatedDate = async (path: string) => {
	const tags = await exiftool.read(path)

	const emptyValues = ['0000:00:00 00:00:00']
	const fields = [
		'DateTimeOriginal',
		'CreateDate',
		'MediaCreateDate',
		'TrackCreateDate',
		'ModifyDate',
	]

	/*
	const fileModifyDate = tags.FileModifyDate?.toString()
	if (fileModifyDate && !emptyValues.includes(fileModifyDate)) {
		return fileModifyDate
	}
	*/

	for (const fieldName of fields) {
		const value = tags[fieldName as keyof Tags]
		if (value && !emptyValues.includes(String(value))) {
			return String(value)
		}
	}

	return ''
}

export const getFileExt = (path: string) => {
	const ext = path.split('.').pop()
	return ext ? ext.toLowerCase() : ''
}

export const getCreatedDate = async (path: string): Promise<string> => {
	const date = await getImageCreatedDate(path)
	if (date) {
		return date
	}

	// Fallback to the file creation date
	const stat = statSync(path)
	const birthtime = new Date(stat?.birthtimeMs).toISOString()
	return birthtime
}

// biome-ignore lint/suspicious/noExplicitAny: fn could return anythign
export const tryCatchSync = (fn: () => any) => {
	try {
		const data = fn()
		return { data }
	} catch (error) {
		return { error }
	}
}
