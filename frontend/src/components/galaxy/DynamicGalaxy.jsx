import { useEffect, useRef } from 'react';
import { GalaxyScene } from './GalaxyScene';

export default function DynamicGalaxy({ isDarkMode = true }) {
  const containerRef = useRef(null);
  const sceneRef = useRef(null);

  // Initialize the 3D scene once
  useEffect(() => {
    if (!containerRef.current) return;

    sceneRef.current = new GalaxyScene(containerRef.current, {
      isDark: isDarkMode,
    });

    return () => {
      if (sceneRef.current) {
        sceneRef.current.dispose();
        sceneRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Mount once — theme changes handled below

  // React to theme changes without remounting the entire WebGL context
  useEffect(() => {
    if (sceneRef.current) {
      sceneRef.current.setTheme(isDarkMode);
    }
  }, [isDarkMode]);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 w-full h-full overflow-hidden transition-colors duration-700"
      style={{
        backgroundColor: isDarkMode ? '#0a0a1a' : '#f8fafc',
      }}
    />
  );
}
