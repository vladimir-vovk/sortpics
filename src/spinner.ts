type Status = 'running' | 'success' | 'error' | ''

type Stop = {
  status: Status
  text: string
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
		this.stream = process.stdout
		this.text = text
		this.frames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏']
		this.interval = 80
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
    const { status, text } = args ?? { status: '', text: '' }
		this.status = status

    if (text !== undefined) {
      this.text = text
    }

		if (this.intervalId) {
			clearInterval(this.intervalId)
		}

		this.render()

		// enable cursor
		this.stream.write('\x1B[?25h')

		if (this.text) {
			this.stream.write('\n')
		}
	}

	update = (text: string) => {
		this.text = text
	}

	getSymbol = () => {
		if (!this.status) {
			return ''
		} else if (this.status === 'running') {
			return this.frames[this.index]
		} else {
			return this.status === 'success' ? '✔' : '✖'
		}
	}

	render = () => {
		this.stream.clearLine(0)
		this.stream.cursorTo(0)

		if (!this.text) {
			return
		}

		this.stream.write(`${this.getSymbol()} ${this.text}`)
	}
}
