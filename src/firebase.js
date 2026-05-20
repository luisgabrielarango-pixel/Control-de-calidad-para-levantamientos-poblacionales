import { initializeApp } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: 'AIzaSyD8oZy3AWVadz3Mdc7SMPn5WxN3ueilsy4',
  authDomain: 'taller-de-clases.firebaseapp.com',
  projectId: 'taller-de-clases',
  storageBucket: 'taller-de-clases.firebasestorage.app',
  messagingSenderId: '144564667384',
  appId: '1:144564667384:web:63a8b951a45e7d3ab1cc0d',
  measurementId: 'G-RL004M30F7',
}

const app = initializeApp(firebaseConfig)

export const db = getFirestore(app)
