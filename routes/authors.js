const express = require('express')
const db = require('../db')

const router = express.Router()

const selectAll = db.prepare('SELECT id,title,created_at FROM authors ORDER BY id')

const selectById = db.prepare(
    'SELECT id,title,created_at FROM authors WHERE id = ?',
)
const insertA = db.prepare('INSERT INTO authors (title) VALUES (?)')
const updateA = db.prepare('UPDATE authors SET title = ? WHERE id = ?')
const deleteA = db.prepare('DELETE FROM authors WHERE id = ?')

router.get('/', (req, res) => {
    res.json(selectAll.all())
})

router.post('/', (req, res) => {
    const rawTitle = req.body?.title

    if (typeof rawTitle !== 'string') {
        return res
            .status(400)
            .json({ error: 'Поле title обязательно и должно быть строкой' })
    }
    0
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

    const { lastInsertRowid } = insertA.run(title)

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
            .json({ error: `Сущность a с id=${id} не найдена` })
    }

    res.json(row)
})

// TODO: PATCH /:id и DELETE /:id

router.patch('/:id', (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            error: 'param id должен быть положительным целым числом',
        });
    }

    const existing = selectById.get(id);
    if (!existing) {
        return res.status(404).json({
            error: `author с id=${id} not found`,
        });
    }

    const rawTitle = req.body?.title;
    if (typeof rawTitle !== 'string') {
        return res.status(400).json({
            error: 'Поле title обязательно и должно быть строкой',
        });
    }

    const title = rawTitle.trim();

    if (title.length === 0) {
        return res.status(400).json({
            error: 'Поле title не может быть пустым',
        });
    }

    if (title.length > 200) {
        return res.status(400).json({
            error: 'Поле title не должно быть длиннее 200 символов',
        });
    }


    updateA.run(title,id)

    res.json(selectById.get(id))

})

router.delete('/:id', (req,res)=>{
    const id = Number(req.params.id)

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            error: 'param id должен быть положительным целым числом',
        });
    }

    const {changes} = deleteA.run(id)

    if (changes === 0){
        return res  
            .status(404)
            .json({error:`Author c if=${id} not found`})
    }

    res.status(204).end()

})

module.exports = router