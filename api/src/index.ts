import express, { type ErrorRequestHandler } from 'express'
import cors from 'cors'
import { tasksRouter } from './routers/tasksRouter.js'
import dotenv from 'dotenv'
import morgan from 'morgan'
import { pool } from './db/config.js'

dotenv.config()

const app = express()

app.get('/', (_req, res) => {
	res.send('Tasks API is running')
})

app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(
	cors({
		origin: process.env.CORS_ORIGIN_URLS?.split(',').map((url) => url.trim())
	})
)
app.use(morgan('dev'))

app.use('/api/tasks', tasksRouter)

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
	const statusCode = err.statusCode || 500

	res.status(statusCode).json({
		message: err.message || 'Internal Server Error'
	})
}

app.use(errorHandler)

const PORT = process.env.PORT || 3000

async function startServer() {
	try {
		await pool.connect().then((client) => client.release())

		console.log('Database connected successfully')

		app.listen(PORT, () => {
			console.log(`Server is running on port ${PORT}`)
		})
	} catch (error) {
		console.error('Failed to start server:', error)
		process.exitCode = 1
	}
}

startServer()
