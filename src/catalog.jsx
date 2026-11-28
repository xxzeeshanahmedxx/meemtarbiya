import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import facultyMale from './assets/faculty-male.webp';
import facultyFemale from './assets/faculty-female.webp';

const artwork = import.meta.glob('./assets/course-*.webp', { eager: true, import: 'default' });
const Catalog = createContext(null);

export async function api(action, fields) {
  const response = await fetch(`/api/${action}`, fields === undefined ? { cache: 'no-store' } : {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(fields)
  });
  if (!response.headers.get('Content-Type')?.includes('application/json')) throw new Error('The school service is unavailable. Please try again.');
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Please try again.');
  return data;
}

export const useCatalog = () => useContext(Catalog);

export function CatalogProvider({ children }) {
  const [data, setData] = useState({ courses: [], faculty: [], ready: false });
  const [error, setError] = useState('');
  const request = useRef(0);
  const refresh = useCallback(async () => {
    const current = ++request.current;
    try {
      const { courses, faculty } = await api('catalog');
      if (current !== request.current) return;
      setData({ ready: true,
        courses: courses.map(c => ({ ...c, image: artwork[`./assets/course-${c.id}.webp`] })),
        faculty: faculty.map(f => ({ ...f, image: f.image === 'female' ? facultyFemale : facultyMale })) });
      setError('');
    } catch (e) { if (current === request.current) setError(e.message); }
  }, []);
  useEffect(() => {
    refresh();
    const events = ['focus','routechange','popstate','pageshow'];
    events.forEach(event => window.addEventListener(event, refresh));
    return () => { ++request.current; events.forEach(event => window.removeEventListener(event, refresh)); };
  }, [refresh]);
  return <Catalog.Provider value={{ ...data, error, refresh }}>{children}</Catalog.Provider>;
}

export function CatalogPending() {
  const { error, refresh } = useCatalog();
  return <main className="class-loading"><section role="status">{error || 'Opening the school catalog…'}
    {error && <p><button className="btn primary" onClick={refresh}>Try again</button></p>}</section></main>;
}
