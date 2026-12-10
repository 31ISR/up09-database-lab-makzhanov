const express = require('express')
const authorsRouter = require('./routes/authors')
const mangaRouter = require('./routes/manga')
const chaptersRouter = require('./routes/chapters')

const app = express()

app.use(express.json())

app.use((req, res, next) => {
    const startedAt = new Date()

    res.on('finish', () => {
        console.log(`${startedAt.toISOString()} - ${req.method} ${req.originalUrl}`)
    })

    next()
})

app.get('/api', (req, res) => {
    res.json({ message: 'Service is healthy' })
})

app.use('/api/authors', authorsRouter)
app.use('/api/manga', mangaRouter)
app.use('/api/chapters', chaptersRouter)



app.use((err, req, res, next) => {
    console.error(err)
    res.status(500).json({ error: 'Внутренняя ошибка сервера' })
})
app.use((req, res) => {
    res.status(404).json({ error: `Маршрут ${req.originalUrl} не найден` })
})
module.exports = app
