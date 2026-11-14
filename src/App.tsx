import { HashRouter, Route, Routes } from 'react-router'
import { TabBar } from './components/TabBar'

/**
 * HashRouter : les URL ressemblent à `/#/historique`. Le serveur ne voit que `/`,
 * donc pas besoin de configuration de réécriture d'URL sur GitHub Pages.
 */
export default function App() {
  return (
    <HashRouter>
      <div className="mx-auto min-h-dvh max-w-xl pb-24">
        <Routes>
          <Route path="/" element={<Placeholder title="Séance" />} />
          <Route path="/programmes" element={<Placeholder title="Programmes" />} />
          <Route path="/progres" element={<Placeholder title="Progrès" />} />
          <Route path="/historique" element={<Placeholder title="Historique" />} />
          <Route path="/plus" element={<Placeholder title="Plus" />} />
        </Routes>
      </div>
      <TabBar />
    </HashRouter>
  )
}

function Placeholder({ title }: { title: string }) {
  return <h1 className="pt-safe px-4 py-6 text-3xl font-black">{title}</h1>
}
