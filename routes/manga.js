const express = require('express')
const db = require('../db')

const router = express.Router()

const selectAll = db.prepare(
    'SELECT id,author_id,title,done,created_at FROM manga ORDER BY id')

const selectById = db.prepare(
    'SELECT id,author_id,title,done,created_at FROM manga WHERE id = ?',
)
const selectParent = db.prepare("SELECT id FROM authors WHERE id = ?")
const insertB = db.prepare('INSERT INTO manga (author_id,title) VALUES (?,?)')
const updateB = db.prepare('UPDATE manga SET title = ?, done = ? WHERE id = ?')
const deleteB = db.prepare('DELETE FROM manga WHERE id = ?')

router.get('/', (req, res) => {
    res.json(selectAll.all().map((row) => ({ ...row, done: Boolean(row.done) })))
})

router.post("/", (req, res) => {
    const aId = Number(req.body?.author_id)

    if (!Number.isInteger(aId) || aId <= 0) {
        return res
            .status(400)
            .json({ error: "Параметр aId должен быть положительным целым числом" })
    }

    const parent = selectParent.get(aId)

    if (!parent) {
        return res
            .status(404)
            .json({
                error: `author с id=${aId} не найден`
            })
    }

    const rawTitle = req.body?.title

    if (typeof rawTitle !== 'string') {
        return res
            .status(400)
            .json({ error: 'pole title obyazatelno i dolzno bit str' })
    }

    const title = rawTitle.trim() // проверьте title по правилам из части 3

    if (title.length === 0) {
        return res.status(400).json({ error: 'pole title not nul' })
    }

    if (title.length > 200) {
        return res.status(400).json({ error: 'pole title not 200 smvl' })
    }

    const { lastInsertRowid } = insertB.run(aId, title)
    const row = selectById.get(lastInsertRowid)

    res.status(201).json({ ...row, done: Boolean(row.done) })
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
            .json({ error: `Манга с id=${id} не найдена` })
    }

    res.json({ ...row, done: Boolean(row.done) })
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
            .json({ error: `Манга с id=${id} не найдена` })
    }

    const body = req.body ?? {}
    const hasTitle = Object.prototype.hasOwnProperty.call(body, 'title')
    const hasDone = Object.prototype.hasOwnProperty.call(body, 'done')

    if (!hasTitle && !hasDone) {
        return res
            .status(400)
            .json({ error: 'Передайте хотя бы одно поле: title или done' })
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
            return res.status(400).json({
                error: 'Поле title не должно быть длиннее 200 символов',
            })
        }
    }

    if (hasDone && typeof body.done !== 'boolean') {
        return res
            .status(400)
            .json({ error: 'Поле done должно быть boolean (true или false)' })
    }

    const done = hasDone ? (body.done ? 1 : 0) : row.done

    updateB.run(title, done, id)
    const updated = selectById.get(id)

    res.json({ ...updated, done: Boolean(updated.done) })
})

router.delete('/:id', (req, res) => {
    const id = Number(req.params.id)

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'params id > 0 dolzhan bit' })
    }

    const { changes } = deleteB.run(id)

    if (changes === 0) {
        return res.status(404).json({ error: `manga c id=${id} not found` })
    }
    res.status(204).end()
})

module.exports = router