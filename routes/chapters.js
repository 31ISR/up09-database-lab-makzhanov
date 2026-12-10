const express = require('express')
const db = require('../db')

const router = express.Router()

const selectAll = db.prepare(
    'SELECT id, manga_id, title, rating, created_at FROM chapters ORDER BY id',
)
const selectById = db.prepare(
    'SELECT id, manga_id, title, rating, created_at FROM chapters WHERE id = ?',
)
const selectParent = db.prepare('SELECT id FROM manga WHERE id = ?')
const insertC = db.prepare(
    'INSERT INTO chapters (manga_id, title, rating) VALUES (?, ?, ?)',
)
const updateC = db.prepare('UPDATE chapters SET title = ?, rating = ? WHERE id = ?')
const deleteC = db.prepare('DELETE FROM chapters WHERE id = ?')

router.get('/', (req, res) => {
    res.json(selectAll.all())
})

router.post('/', (req, res) => {
    const parentId = Number(req.body?.manga_id)

    if (!Number.isInteger(parentId) || parentId <= 0) {
        return res.status(400).json({
            error: 'Параметр manga_id должен быть положительным целым числом',
        })
    }

    if (!selectParent.get(parentId)) {
        return res
            .status(404)
            .json({ error: `Манга с id=${parentId} не найдена` })
    }

    const rawTitle = req.body?.title

    if (typeof rawTitle !== 'string') {
        return res
            .status(400)
            .json({ error: 'Поле title обязательно и должно быть строкой' })
    }

    const title = rawTitle.trim()

    if (title.length === 0) {
        return res
            .status(400)
            .json({ error: 'Поле title не может быть пустым' })
    }

    if (title.length > 200) {
        return res
            .status(400)
            .json({ error: 'Поле title не должно быть длиннее 200 символов' })
    }

    const rating = req.body?.rating

    if (
        typeof rating !== 'number' ||
        !Number.isInteger(rating) ||
        rating < 1 ||
        rating > 5
    ) {
        return res
            .status(400)
            .json({ error: 'Поле rating должно быть целым числом от 1 до 5' })
    }

    const { lastInsertRowid } = insertC.run(parentId, title, rating)

    res.status(201).json(selectById.get(lastInsertRowid))
})

router.get('/:id', (req, res) => {
    const id = Number(req.params.id)

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            error: 'Параметр id должен быть положительным целым числом',
        })
    }

    const row = selectById.get(id)

    if (!row) {
        return res
            .status(404)
            .json({ error: `Глава с id=${id} не найдена` })
    }

    res.json(row)
})

router.patch('/:id', (req, res) => {
    const id = Number(req.params.id)

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            error: 'Параметр id должен быть положительным целым числом',
        })
    }

    const row = selectById.get(id)

    if (!row) {
        return res
            .status(404)
            .json({ error: `Глава с id=${id} не найдена` })
    }

    const body = req.body ?? {}
    const hasTitle = Object.prototype.hasOwnProperty.call(body, 'title')
    const hasRating = Object.prototype.hasOwnProperty.call(body, 'rating')

    if (!hasTitle && !hasRating) {
        return res
            .status(400)
            .json({ error: 'Передайте хотя бы одно поле: title или rating' })
    }

    let title = row.title

    if (hasTitle) {
        if (typeof body.title !== 'string') {
            return res
                .status(400)
                .json({ error: 'Поле title обязательно и должно быть строкой' })
        }

        title = body.title.trim()

        if (title.length === 0) {
            return res
                .status(400)
                .json({ error: 'Поле title не может быть пустым' })
        }

        if (title.length > 200) {
            return res
                .status(400)
                .json({ error: 'Поле title не должно быть длиннее 200 символов' })
        }
    }

    if (
        hasRating &&
        (typeof body.rating !== 'number' ||
            !Number.isInteger(body.rating) ||
            body.rating < 1 ||
            body.rating > 5)
    ) {
        return res
            .status(400)
            .json({ error: 'Поле rating должно быть целым числом от 1 до 5' })
    }

    const rating = hasRating ? body.rating : row.rating

    updateC.run(title, rating, id)

    res.json(selectById.get(id))
})

router.delete('/:id', (req, res) => {
    const id = Number(req.params.id)

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            error: 'Параметр id должен быть положительным целым числом',
        })
    }

    const { changes } = deleteC.run(id)

    if (changes === 0) {
        return res
            .status(404)
            .json({ error: `Глава с id=${id} не найдена` })
    }

    res.status(204).end()
})

module.exports = router