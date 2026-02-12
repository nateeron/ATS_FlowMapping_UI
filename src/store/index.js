import { createStore, applyMiddleware } from 'redux'
import { thunk } from 'redux-thunk'
import mapReducer from './mapSlice'

export const store = createStore(mapReducer, applyMiddleware(thunk))
