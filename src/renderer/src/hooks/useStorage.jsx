import { useEffect, useState } from 'react'
import {StorageService} from '../services/Storage'

export function useStorageData() {
  const [data, setDataState] = useState(StorageService.get())

  useEffect(() => {
    let unsub
    StorageService.init().then(() => {
      unsub = StorageService.subscribe(setDataState)
    })
    return () => unsub && unsub()
  }, [])

  const setData = (value) => {
    let newData = value
    if (typeof value === 'function') {
      // If the user passed a function (like React's setState)
      newData = value(StorageService.get())
    }
    StorageService.saveData(newData) // ✅ Save a plain object
  }

  return [data, setData]
}
