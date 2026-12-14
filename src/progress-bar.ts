import { blue, gray, green, red, yellow } from 'ansis'
import { SPINNERS_CONFIG } from './spinners-config.js'
import { random, tryCatchSync } from './utils.js'

type Status = 'running' | 'success' | 'fail'

type Constructor = {
	value?: number
	total?: number
	barSize?: number
	prefix?: string
}

type Stop = {
	clear?: boolean
	status?: Status
	prefix?: string
}

type Spinner = {
	frames: string[]
	interval: number
	index: number
	intervalId: null | NodeJS.Timeout
}

export class ProgressBar {
	stream: typeof process.stdout
	barSize: number
	value: number
	total: number
	etaData: { value: number; time: number }[]
	prefix: string
	status: Status
	spinner: Spinner

	constructor(args?: Constructor) {
		const { value, total, barSize, prefix } = args ?? {}
		this.stream = process.stdout
		this.barSize = barSize ?? 30
		this.value = value ?? 0
		this.total = total ?? 100
		this.etaData = [] // the data to calculate eta { value, time }
		this.prefix = prefix ?? ''
		this.status = 'running' // success, fail

		const { frames, interval } = random(SPINNERS_CONFIG)
		this.spinner = {
			frames,
			interval,
			index: 0,
			intervalId: null,
		}
	}

	percent = () => {
		const v = Math.floor((this.value / this.total) * 100)
		return Number.isNaN(v) || v === Infinity || v === -Infinity ? '--' : v
	}

	getSpinnerChar = () => {
		if (this.status === 'running') {
			return green(this.spinner.frames[this.spinner.index])
		} else {
			return this.status === 'success' ? green('✔') : red('✖')
		}
	}

	bar = () => {
		const prefix = this.prefix ? ` ${this.prefix}` : ''
		const spinnerChar = this.getSpinnerChar()

		if (this.status === 'success') {
			this.stream.clearLine(0)
			this.stream.cursorTo(0)
			return ` ${spinnerChar}${prefix}`
		}

		const p = Math.floor((this.value / this.total) * this.barSize)
		const progress = Number.isNaN(p) || p === Infinity || p < 0 ? 0 : p
		const isDone = progress === this.barSize

		const { data: leftValue } = tryCatchSync(() => {
			return progress > 0 || progress <= this.barSize
				? new Array(progress).fill(green`━`)
				: []
		})
		const left = leftValue ?? []

		if (progress > 0 && progress < this.barSize) {
			left[left.length - 1] = green`╸`
		}

		const { data: rightValue } = tryCatchSync(() => {
			return isDone ? [] : new Array(this.barSize - progress).fill(gray`━`)
		})
		const right = rightValue ?? []

		const bar = `${left.join('')}${right.join('')}`
		const percent = yellow`${String(this.percent()).padStart(3, ' ')}%`
		const eta = blue`${this.formatEta()}`

		return ` ${spinnerChar}${prefix} ${bar} ${percent} ${eta}`
	}

	addEtaData = (value: number) => {
		if (!this.etaData.length || !this.etaData[0]) {
			this.etaData = [{ value, time: Date.now() }]
		} else {
			this.etaData = [this.etaData[0], { value, time: Date.now() }]
		}
	}

	getEta = (): number | undefined => {
		if (this.etaData.length < 2) {
			return undefined
		}

		const length = this.etaData.length
		const last = this.etaData[length - 1]
		const prev = this.etaData[0]

		if (!last || !prev) {
			return undefined
		}

		// velocity of changing value per second
		const velocity =
			(last.value - prev.value) / ((last.time - prev.time) / 1000)
		const left = this.total - last.value
		const eta = Number((left / velocity).toFixed(2)) // seconds

		return eta
	}

	formatEta = () => {
		const eta = this.getEta()

		if (!eta || !Number.isFinite(eta)) {
			return '-:--:--'
		}

		const hours = Math.floor(eta / 60 / 60)
		const minutes = Math.floor((eta - hours * 60 * 60) / 60)
		const seconds = Math.floor(eta - hours * 60 * 60 - minutes * 60) || 1
		const h = String(hours).padStart(1, '0')
		const mm = String(minutes).padStart(2, '0')
		const ss = String(seconds).padStart(2, '0')

		return `${h}:${mm}:${ss}`
	}

	start = () => {
		// disable cursor
		this.stream.write('\x1B[?25l')
		this.addEtaData(0)
		this.render()

		this.spinner.intervalId = setInterval(() => {
			if (this.spinner.index === this.spinner.frames.length - 1) {
				this.spinner.index = 0
			} else {
				this.spinner.index++
			}

			this.render()
		}, this.spinner.interval)
	}

	render = () => {
		this.stream.cursorTo(0)
		this.stream.write(this.bar())
	}

	set = (value: number) => {
		this.value = value
		this.render()
		this.addEtaData(value)
	}

	stop = (args?: Stop) => {
		const { clear, prefix } = args ?? {}

		if (prefix) {
			this.prefix = prefix
		}

		if (this.spinner.intervalId) {
			clearInterval(this.spinner.intervalId)
		}

		if (clear) {
			this.stream.clearLine(0)
			this.stream.cursorTo(0)
		}

		// enable cursor
		this.stream.write('\x1B[?25h')
		// this.stream.write('\n')
	}
}
