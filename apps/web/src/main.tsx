// Fecha y hora: 2026-11-28 08:55:30-04:00
import React from 'react';
import ReactDOM from 'react-dom/client';
import { registerPlatformStorage } from '@aiposts/core';
import App from './App';
import './styles/index.css';

// Inyectar adaptador de almacenamiento web en el núcleo agnóstico al DOM
if (typeof window !== 'undefined' && window.localStorage) {
  registerPlatformStorage({
    getItem: (key) => window.localStorage.getItem(key),
    setItem: (key, value) => window.localStorage.setItem(key, value),
    removeItem: (key) => window.localStorage.removeItem(key),
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
