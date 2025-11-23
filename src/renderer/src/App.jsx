/* eslint-disable react/prop-types */

import { icons } from './components/Icons'
// import { initialData } from './data/data'
import { useEffect, useState } from 'react'
import { CardModal } from './components/Card'
// import { Background } from './components/Background'
import { AddListForm, List } from './components/List'
import { useStorageData } from './hooks/useStorage'

function App() {
  // const ipcHandle = () => window.electron.ipcRenderer.send('ping')
  // const [data, setData] = useState(initialData)
  const [data, setData] = useStorageData()
  const [selectedCard, setSelectedCard] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [draggingTarget, setDraggingTarget] = useState({
    listId: null,
    cardId: null
  })

  // --- Modal Functions ---
  const openModal = (card) => {
    setSelectedCard(card)
    setIsModalOpen(true)
  }

  const closeModal = () => {
    setSelectedCard(null)
    setIsModalOpen(false)
  }

  // --- Data-mutation Functions ---

  const addList = (title) => {
    const newListId = `list-${Date.now()}`
    const newList = {
      id: newListId,
      title,
      cardIds: []
    }

    setData((prev) => ({
      ...prev,
      lists: {
        ...prev.lists,
        [newListId]: newList
      },
      listOrder: [...prev.listOrder, newListId]
    }))
  }

  const addCard = (listId, title) => {
    const newCardId = `card-${Date.now()}`
    const newCard = {
      id: newCardId,
      title,
      description: '',
      subtasks: []
    }

    setData((prev) => {
      const list = prev.lists[listId]
      return {
        ...prev,
        cards: {
          ...prev.cards,
          [newCardId]: newCard
        },
        lists: {
          ...prev.lists,
          [listId]: {
            ...list,
            cardIds: [...list.cardIds, newCardId]
          }
        }
      }
    })
  }

  const updateCard = (updatedCard) => {
    // Update the card in the main data
    setData((prev) => ({
      ...prev,
      cards: {
        ...prev.cards,
        [updatedCard.id]: updatedCard
      }
    }))
    // Update the card in the modal
    setSelectedCard(updatedCard)
  }

  const deleteCard = (cardId) => {
    setData((prev) => {
      // Create a new cards object without the deleted card
      const newCards = { ...prev.cards }
      delete newCards[cardId]

      // Create a new lists object with the cardId removed
      const newLists = { ...prev.lists }
      for (const listId in newLists) {
        newLists[listId].cardIds = newLists[listId].cardIds.filter((id) => id !== cardId)
      }

      return {
        ...prev,
        cards: newCards,
        lists: newLists
      }
    })
    closeModal()
  }

  // --- Drag and Drop Handlers ---

  const handleDragStart = (e, listId, cardId) => {
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', cardId) // Set data for Firefox
    setDraggingTarget({ listId, cardId })
  }

  const handleDragOver = (e) => {
    e.preventDefault() // Necessary to allow drop
    e.dataTransfer.dropEffect = 'move'
  }

  const handleDrop = (e, targetListId) => {
    e.preventDefault()
    const { listId: sourceListId, cardId } = draggingTarget

    if (!cardId) return

    // If dropping in the same list, do nothing (we handle re-ordering later if needed)
    if (sourceListId === targetListId) {
      // Find the card being dragged over
      const dropTargetCard = e.target.closest('[data-card-id]')
      if (!dropTargetCard) {
        // Dropped on the list but not on a card (e.g., at the end)
        moveCard(sourceListId, targetListId, cardId, null)
      } else {
        const targetCardId = dropTargetCard.dataset.cardId
        if (targetCardId !== cardId) {
          moveCard(sourceListId, targetListId, cardId, targetCardId)
        }
      }
    } else {
      // Moving to a different list
      const dropTargetCard = e.target.closest('[data-card-id]')
      const targetCardId = dropTargetCard ? dropTargetCard.dataset.cardId : null
      moveCard(sourceListId, targetListId, cardId, targetCardId)
    }

    setDraggingTarget({ listId: null, cardId: null })
  }

  const moveCard = (sourceListId, targetListId, cardId, targetCardId) => {
    setData((prev) => {
      const newLists = { ...prev.lists }

      // 1. Remove from source list
      const sourceList = { ...newLists[sourceListId] }
      sourceList.cardIds = sourceList.cardIds.filter((id) => id !== cardId)
      newLists[sourceListId] = sourceList

      // 2. Add to target list
      const targetList = { ...newLists[targetListId] }
      const targetCardIds = [...targetList.cardIds]

      if (targetCardId) {
        // Insert before the target card
        const targetIndex = targetCardIds.indexOf(targetCardId)
        if (targetIndex !== -1) {
          targetCardIds.splice(targetIndex, 0, cardId)
        } else {
          // Fallback: add to end if target card not found (shouldn't happen)
          targetCardIds.push(cardId)
        }
      } else {
        // Add to the end of the list
        targetCardIds.push(cardId)
      }

      targetList.cardIds = targetCardIds
      newLists[targetListId] = targetList

      return {
        ...prev,
        lists: newLists
      }
    })
  }

  // --- List Drag Handlers ---
  const handleListDragStart = (e, listId) => {
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', listId)
    setDraggingTarget({ listId, cardId: null }) // Set listId, cardId is null
  }

  const handleListDrop = (e, targetListId) => {
    e.preventDefault()
    const sourceListId = draggingTarget.listId

    // Only proceed if we are dragging a list (cardId is null)
    if (!sourceListId || draggingTarget.cardId) {
      setDraggingTarget({ listId: null, cardId: null })
      return
    }

    if (sourceListId === targetListId) {
      setDraggingTarget({ listId: null, cardId: null })
      return
    }

    setData((prev) => {
      const newListOrder = [...prev.listOrder]

      const sourceIndex = newListOrder.indexOf(sourceListId)
      const targetIndex = newListOrder.indexOf(targetListId)

      if (sourceIndex === -1 || targetIndex === -1) return prev // Should not happen

      // Remove from old position
      const [movedList] = newListOrder.splice(sourceIndex, 1)
      // Insert at new position
      newListOrder.splice(targetIndex, 0, movedList)

      return {
        ...prev,
        listOrder: newListOrder
      }
    })

    setDraggingTarget({ listId: null, cardId: null })
  }
  useEffect(() => {
    const styleId = 'custom-scrollbar-style'
    // Check if the style tag already exists
    if (document.getElementById(styleId)) {
      return
    }

    const style = document.createElement('style')
    style.id = styleId
    style.innerHTML = `
      /* --- Custom Scrollbar --- */
      
      /* Works on Chrome, Edge, and Safari */
      ::-webkit-scrollbar {
        width: 10px;
        height: 10px;
      }

      ::-webkit-scrollbar-track {
        background: #1a202c; /* gray-900 */
        border-radius: 10px;
      }

      ::-webkit-scrollbar-thumb {
        background: #4a5568; /* gray-600 */
        border-radius: 10px;
        border: 2px solid #1a202c; /* gray-900 - creates a nice padding effect */
      }

      ::-webkit-scrollbar-thumb:hover {
        background: #718096; /* gray-500 */
      }

      /* For Firefox */
      /* Note: Firefox scrollbar styling is less customizable */
      body, div {
        scrollbar-width: thin;
        scrollbar-color: #4a5568 #1a202c; /* thumb and track */
      }
    `

    document.head.appendChild(style)

    // Cleanup: remove the style tag when the component unmounts
    return () => {
      const styleTag = document.getElementById(styleId)
      if (styleTag) {
        document.head.removeChild(styleTag)
      }
    }
  }, [])

  return (
    <>
      <div className="flex flex-col h-screen w-full text-white font-sans">
        {/* Header */}
        <header className="flex-shrink-0 p-4 border-b border-gray-700 shadow-md">
          <div className="flex items-center space-x-3">
            <icons.Trello />
            <h1 className="text-xl font-bold">Pihh&apos;s trello clone</h1>
          </div>
        </header>

        {/* Board */}
        <main className="flex-1 flex overflow-x-auto p-4 space-x-4">
           {/* <Background />  */}
          {data?.listOrder &&
            data.listOrder.map((listId) => {
              const list = data.lists[listId] 
              const cards = list.cardIds.map((cardId) => data.cards[cardId])
              return (
                <List
                  key={list.id}
                  list={list}
                  cards={cards}
                  onAddCard={addCard}
                  onCardClick={openModal}
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, list.id)}
                  onCardDragStart={handleDragStart}
                  onListDragStart={(e) => handleListDragStart(e, list.id)}
                  onListDrop={(e) => handleListDrop(e, list.id)}
                />
              )
            })}
          <AddListForm onAddList={addList} />
        </main>

        {/* Modal */}
        {isModalOpen && selectedCard && (
          <CardModal
            card={selectedCard}
            onClose={closeModal}
            onUpdate={updateCard}
            onDelete={deleteCard}
          />
        )}
      </div>
    </>
  )
}

export default App
