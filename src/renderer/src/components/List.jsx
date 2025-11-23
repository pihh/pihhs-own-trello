/* eslint-disable prettier/prettier */
/* eslint-disable react/prop-types */
import { motion, AnimatePresence } from 'framer-motion'
import { useState } from 'react'
import { icons } from './Icons'
import { Card } from './Card'

// --- List Component ---
export function List({
  list,
  cards,
  onAddCard,
  onCardClick,
  onDragOver,
  onDrop,
  onCardDragStart,
  onListDragStart,
  onListDrop
}) {
  const [isAddingCard, setIsAddingCard] = useState(false)
  const [newCardTitle, setNewCardTitle] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (newCardTitle.trim()) {
      onAddCard(list.id, newCardTitle.trim())
      setNewCardTitle('')
      setIsAddingCard(false)
    }
  }

  return (
    <div
      className="List flex-shrink-0 w-72  rounded-lg shadow-lg flex flex-col h-full max-h-full"
      onDragOver={onDragOver}
      onDrop={onListDrop} // Use the list drop handler here
      data-list-id={list.id}
    >
      {/* List Header */}
      <div
        className="flex  justify-between items-center p-3 border-b border-gray-700 cursor-grab"
        draggable="true"
        onDragStart={onListDragStart}
      >
        <h2 className="font-semibold">{list.title}</h2>
        <span className="text-sm text-gray-400 bg-gray-700 rounded-full px-2 py-0.5">
          {cards.length}
        </span>
      </div>

      {/* List Cards */}
      <div
        className="flex-1 overflow-y-auto p-3 space-y-3 relative"
        style={{
          backdropFilter: 'blur(2px)',
              background: "rgba(0,0,0,0.05)"

        }}
        onDragOver={onDragOver}
        onDrop={onDrop} // Use the card drop handler here
      >
        <AnimatePresence>
          {cards.map((card) => (
            <motion.div
              key={card.id}
              layout // 👈 enables auto position transition
              transition={{
                type: 'spring',
                stiffness: 500,
                damping: 40
              }}
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
            >
              <Card
                key={card.id}
                card={card}
                onClick={() => onCardClick(card)}
                onDragStart={(e) => onCardDragStart(e, list.id, card.id)}
              />
            </motion.div>
          ))}
        </AnimatePresence>
        <div className="h-1"></div> {/* Drop spacer */}
      </div>

      {/* List Footer (Add Card) */}
      <div className="p-3 border-t border-gray-700">
        {isAddingCard ? (
          <form onSubmit={handleSubmit}>
            <input
              type="text"
              autoFocus
              className="w-full p-2 rounded bg-gray-700 border border-gray-600 focus:border-blue-500 outline-none"
              placeholder="Enter card title..."
              value={newCardTitle}
              onChange={(e) => setNewCardTitle(e.target.value)}
              onBlur={() => setIsAddingCard(false)}
            />
            <button type="submit" className="hidden"></button>
          </form>
        ) : (
          <button
            onClick={() => setIsAddingCard(true)}
            className="flex items-center space-x-2 text-gray-400 hover:text-white hover:bg-gray-700 w-full p-2 rounded"
          >
            <icons.Plus />
            <span>Add a card</span>
          </button>
        )}
      </div>
    </div>
  )
}

// --- Add List Form ---
export function AddListForm({ onAddList }) {
  const [isAdding, setIsAdding] = useState(false)
  const [title, setTitle] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (title.trim()) {
      onAddList(title.trim())
      setTitle('')
      setIsAdding(false)
    }
  }

  if (!isAdding) {
    return (
      <button
        onClick={() => setIsAdding(true)}
        className="flex-shrink-0 w-72 h-12 flex items-center space-x-2 text-gray-400 hover:text-white bg-gray-800/50 hover:bg-gray-800/80 p-3 rounded-lg"
      >
        <icons.Plus />
        <span>Add another list</span>
      </button>
    )
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex-shrink-0 w-72 bg-gray-800 p-3 rounded-lg shadow-lg"
    >
      <input
        type="text"
        autoFocus
        className="w-full p-2 rounded bg-gray-700 border border-gray-600 focus:border-blue-500 outline-none"
        placeholder="Enter list title..."
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <div className="flex items-center space-x-2 mt-2">
        <button
          type="submit"
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded text-white font-semibold"
        >
          Add List
        </button>
        <button
          type="button"
          onClick={() => setIsAdding(false)}
          className="p-2 text-gray-400 hover:text-white"
        >
          <icons.X />
        </button>
      </div>
    </form>
  )
}
