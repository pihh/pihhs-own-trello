import localforage from 'localforage'
import { initialData } from '../data/data'

localforage.config({
  name: 'TodoAppDB',
  storeName: 'todoItems',
  description: 'Storage for Todo Application data'
})

const TODO_DATA_KEY = 'Todo::Data'

let subscribers = new Set()
let currentData = {}

/**
 * Notify all subscribers that data has changed
 */
function notify() {
  for (const fn of subscribers) fn(currentData)
}

/**
 * Subscribe to changes
 */
function subscribe(fn) {
  subscribers.add(fn)
  fn(currentData) // immediately push current data
  return () => subscribers.delete(fn)
}

async function getInitialData() {
  try {
    const data = await localforage.getItem(TODO_DATA_KEY)
    currentData = data || initialData
    return currentData
  } catch (error) {
    console.error('Error retrieving data:', error)
    return {}
  }
}
async function saveData(data) {
  try {
    if (typeof data === 'function') {
      throw new Error('saveData received a function instead of plain data object')
    }
    await localforage.setItem(TODO_DATA_KEY, data)
    currentData = data
    notify()
  } catch (error) {
    console.error('Error saving data:', error)
  }
}

async function init() {
  await getInitialData()
  // optional: listen to storage events from other tabs
  window.addEventListener('storage', async (e) => {
    if (e.key === TODO_DATA_KEY) {
      currentData = await localforage.getItem(TODO_DATA_KEY)
      notify()
    }
  })
}

export const StorageService = {
  init,
  get: () => currentData,
  getInitialData,
  saveData,
  subscribe
}
