import { ToastProvider } from './context/ToastContext'
import IntakeForm from './IntakeForm'

export default function App() {
  return <ToastProvider><IntakeForm /></ToastProvider>
}
