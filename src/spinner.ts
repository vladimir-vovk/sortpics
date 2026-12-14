import { green, red } from 'ansis'
import { SPINNERS_CONFIG } from './spinners-config'
import { random } from './utils'

type Status = 'running' | 'success' | 'error'

type Stop = {
	status?: Status
	text?: string
	clear?: boolean
}

export class Spinner {
	stream: typeof process.stdout
	text: string
	frames: string[]
	interval: number
	index: number
	intervalId: null | NodeJS.Timeout
	status: Status

	constructor(text: string) {
		const { frames, interval } = random(SPINNERS_CONFIG)
		this.stream = process.stdout
		this.text = text
		this.frames = frames
		this.interval = interval
		this.index = 0
		this.intervalId = null
		this.status = 'running'
	}

	start = () => {
		// disable cursor
		this.stream.write('\x1B[?25l')

		this.intervalId = setInterval(() => {
			if (this.index === this.frames.length - 1) {
				this.index = 0
			} else {
				this.index++
			}

			this.render()
		}, this.interval)
	}

	stop = (args?: Stop) => {
		const { status, text, clear } = args ?? { clear: true }

		if (this.intervalId) {
			clearInterval(this.intervalId)
		}

		if (clear) {
			this.stream.clearLine(0)
			this.stream.cursorTo(0)
			// enable cursor
			this.stream.write('\x1B[?25h')
			return
		}

		if (status) {
			this.status = status
		}

		if (text !== undefined) {
			this.text = text
		}

		this.render()
		// enable cursor
		this.stream.write('\x1B[?25h')
		this.stream.write('\n')
	}

	update = (text: string) => {
		this.text = text
	}

	getSymbol = () => {
		if (this.status === 'running') {
			return green`${this.frames[this.index]}`
		} else {
			return this.status === 'success' ? green`✔` : red`✖`
		}
	}

	render = () => {
		this.stream.clearLine(0)
		this.stream.cursorTo(0)

		const text = this.text ? ` ${this.text}` : ''
		this.stream.write(` ${this.getSymbol()}${text}`)
	}
}
