import { AlertTriangle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';

export function ElectronWarning() {
  const isElectron = typeof window !== 'undefined' && window.electronAPI;

  if (isElectron) {
    return null;
  }

  return (
    <Alert variant="destructive" className="mb-6">
      <AlertTriangle className="h-4 w-4" />
      <AlertTitle>Mode Navigateur Détecté</AlertTitle>
      <AlertDescription>
        Cette application nécessite <strong>Electron</strong> pour fonctionner correctement.
        En mode navigateur, les appels API vers KoboCollect sont bloqués par CORS.
        <br />
        <br />
        <strong>Pour utiliser l'application :</strong>
        <ol className="list-decimal list-inside mt-2 space-y-1">
          <li>Installez les dépendances : <code className="bg-black/10 px-1 rounded">npm install</code></li>
          <li>Lancez en mode Electron : <code className="bg-black/10 px-1 rounded">npm run electron:dev</code></li>
        </ol>
      </AlertDescription>
    </Alert>
  );
}
