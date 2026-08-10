import { useState, useEffect, useMemo, useCallback, memo } from 'react';
import DynamicGalaxy from './components/galaxy/DynamicGalaxy';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const API_URL = import.meta.env.VITE_API_URL || 'http://simulador-bancario.test';

// Mapeo de colores representativos por entidad bancaria para UI/UX
const obtenerColorBanco = (nombre = '') => {
  const n = nombre.toLowerCase();
  if (n.includes('pichincha')) return 'text-amber-600 dark:text-yellow-400'; // Amarillo
  if (n.includes('guayaquil')) return 'text-purple-600 dark:text-purple-400'; // Violeta
  if (n.includes('pacífico') || n.includes('pacifico')) return 'text-sky-600 dark:text-sky-400'; // Azul Pacífico
  if (n.includes('biess') || n.includes('iess')) return 'text-blue-600 dark:text-blue-400'; // Azul Institucional
  if (n.includes('produbanco')) return 'text-green-600 dark:text-green-400'; // Verde
  if (n.includes('austro')) return 'text-red-600 dark:text-red-400'; // Rojo
  if (n.includes('solidario')) return 'text-orange-600 dark:text-orange-400'; // Naranja
  if (n.includes('banecuador')) return 'text-emerald-600 dark:text-emerald-400'; // Verde Esmeralda
  if (n.includes('rumiñahui') || n.includes('bgr')) return 'text-teal-600 dark:text-teal-400'; // Verde Institucional BGR
  return 'text-gray-900 dark:text-gray-100'; // Color por defecto
};

// Componente memoizado para tarjetas de bancos
const TarjetaBanco = memo(({ banco, index, onSelect, formatearMoneda, temaOscuro }) => {
  const [isHovered, setIsHovered] = useState(false);
  
  return (
    <div 
      className={`relative rounded-2xl p-6 transition-all duration-500 cursor-pointer group bg-white dark:bg-gray-900  border border-gray-200 dark:border-gray-800 shadow-lg hover:shadow-sm dark:bg-gray-900 dark:shadow-sm flex flex-col h-full`}
      style={{ animationDelay: `${index * 100}ms` }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >

      {index === 0 && (
        <div className="absolute top-4 left-4 bg-gray-900 dark:bg-white dark:text-gray-900 text-white text-xs font-bold px-3 py-1 rounded-full z-10 shadow-lg ">
          Mejor Tasa
        </div>
      )}
      
      <div className="flex flex-col gap-4 mt-8 flex-grow">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h3 className={`text-2xl font-bold tracking-tight ${obtenerColorBanco(banco.banco_nombre)}`}>
              {banco.banco_nombre}
            </h3>
            <p className={`text-sm mt-1 text-gray-600 dark:text-gray-500`}>
              {banco.nombre_comercial}
            </p>
          </div>
          <div className={`p-3 rounded-full flex-shrink-0 bg-gray-100 dark:bg-gray-800 shadow-md`}>
            <svg className="w-6 h-6 text-gray-600 dark:text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
            </svg>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className={`text-xs font-semibold px-3 py-1 rounded-full capitalize bg-gray-100 text-gray-700 shadow-sm dark:bg-gray-800 dark:text-gray-300`}>
            {banco.categoria_estandarizada}
          </span>
        </div>

        <div className={`rounded-2xl p-4 border bg-white dark:bg-gray-900  border-gray-200 dark:border-gray-800 shadow-inner dark:bg-gray-950 dark:border-gray-800`}>
          <p className={`text-sm italic line-clamp-2 text-gray-700 dark:text-gray-400`}>
            "{banco.condiciones_especiales || 'Revisar condiciones en agencia.'}"
          </p>
          <div className={`flex gap-4 mt-3 text-xs font-medium text-gray-600 dark:text-gray-500`}>
            {banco.monto_maximo && <span>Monto Máx: <span className={`font-bold text-gray-800 dark:text-gray-100`}>{formatearMoneda(banco.monto_maximo)}</span></span>}
            {banco.plazo_maximo && <span>Plazo Máx: <span className={`font-bold text-gray-800 dark:text-gray-100`}>{banco.plazo_maximo} meses</span></span>}
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 mt-auto">
          <div>
            <div className={`font-bold text-black tracking-tighter dark:text-white ${banco.tasa_interes_anual ? 'text-3xl' : 'text-lg mt-1'}`}>
              {banco.tasa_interes_anual ? `${banco.tasa_interes_anual}%` : (banco.tasa_tipo === 'relative' ? 'Tasa Preferencial' : 'Tasa No Disponible')}
            </div>
            <div className={`text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400 mt-1`}>
              {banco.tasa_interes_anual ? 'Tasa Anual' : (banco.tasa_tipo === 'relative' ? 'Tasa Relativa / Ver portal' : 'Revisar portal oficial')}
            </div>
          </div>
          <div className="flex gap-2">
            <a 
              href={banco.url_origen || '#'}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center justify-center font-medium text-sm py-2 px-4 rounded-xl transition-all shadow-md border border-gray-200 bg-white text-black hover:bg-gray-50 dark:border-gray-700 dark:bg-[#111] dark:text-white dark:hover:bg-[#222] transform hover:-translate-y-0.5 whitespace-nowrap`}
            >
              Más info ↗
            </a>
            {banco.tasa_interes_anual && (
              <button 
                onClick={() => onSelect(banco)}
                className={`inline-flex items-center justify-center font-medium text-sm py-2 px-4 rounded-xl transition-all shadow-lg bg-black text-white hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200 transform hover:-translate-y-0.5 whitespace-nowrap`}
              >
                Simular →
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});

// Componente memoizado para filas de tabla
const FilaTabla = memo(({ fila, tablaActiva, temaOscuro }) => {
  const esGracia = fila.tipo === 'Gracia';
  return (
    <tr className={`transition-colors ${
      esGracia 
        ? 'bg-gray-100/50 hover:bg-gray-200/70 dark:bg-gray-800/50 dark:hover:bg-gray-700/50'
        : 'hover:bg-gray-50 dark:hover:bg-gray-800/30'
    }`}>
      <td className={`p-4 font-bold text-gray-800 dark:text-gray-100`}>{fila.periodo}</td>
      <td className="p-4">
        <span className={`px-3 py-1 rounded-full text-xs font-bold ${
          esGracia 
            ? 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300' 
            : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
        }`}>
          {fila.tipo}
        </span>
      </td>
      <td className={`p-4 font-bold text-gray-800 dark:text-gray-100`}>${fila.cuota}</td>
      <td className="p-4 text-gray-500 dark:text-gray-400 font-medium">${fila.interes}</td>
      <td className={`p-4 font-medium text-gray-800 dark:text-gray-200`}>${fila.amortizacion}</td>
      <td className={`p-4 font-semibold text-gray-800 dark:text-gray-100`}>${fila.saldo}</td>
    </tr>
  );
});

function App() {
  const [vistaActiva, setVistaActiva] = useState('manual');
  const [temaOscuro, setTemaOscuro] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.theme === 'dark' || (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
    return true;
  });

  useEffect(() => {
    const root = window.document.documentElement;
    if (temaOscuro) {
      root.classList.add('dark');
      localStorage.theme = 'dark';
      document.querySelector('meta[name="color-scheme"]').content = 'dark';
    } else {
      root.classList.remove('dark');
      localStorage.theme = 'light';
      document.querySelector('meta[name="color-scheme"]').content = 'light';
    }
  }, [temaOscuro]);
  const [capital, setCapital] = useState('');
  const [frecuencia, setFrecuencia] = useState('mensual');
  const [periodos, setPeriodos] = useState('');
  const [tasa, setTasa] = useState('');
  const [gracia, setGracia] = useState('0'); 
  const [resultado, setResultado] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [tablaActiva, setTablaActiva] = useState('frances');
  const [filasVisibles, setFilasVisibles] = useState(50);
  
  const [busquedaMonto, setBusquedaMonto] = useState('');
  const [busquedaPlazo, setBusquedaPlazo] = useState('');
  const [busquedaTipo, setBusquedaTipo] = useState(''); 
  const [bancosEncontrados, setBancosEncontrados] = useState([]);
  const [buscandoBancos, setBuscandoBancos] = useState(false);
  
  const [errorBusqueda, setErrorBusqueda] = useState(null);
  const [errorCapital, setErrorCapital] = useState(null);
  const [errorPeriodos, setErrorPeriodos] = useState(null);
  const [errorTasa, setErrorTasa] = useState(null);
  const [errorGracia, setErrorGracia] = useState(null);
  
  const [flipFrances, setFlipFrances] = useState(false);
  const [flipAleman, setFlipAleman] = useState(false);
  const [flipAhorro, setFlipAhorro] = useState(false);
  const [flipTendencia, setFlipTendencia] = useState(false);
  const [flipExportar, setFlipExportar] = useState(false);
  
  const [limiteMonto, setLimiteMonto] = useState(null);
  const [limitePlazo, setLimitePlazo] = useState(null);
  const [bancoSeleccionado, setBancoSeleccionado] = useState(null);

  const nombresPeriodos = useMemo(() => ({
    semanal: 'Semanas', quincenal: 'Quincenas', mensual: 'Meses',
    bimestral: 'Bimestres', trimestral: 'Trimestres', semestral: 'Semestres', anual: 'Años'
  }), []);

  const formatearMoneda = useCallback((valor) => {
    if (!valor) return '';
    return new Intl.NumberFormat('es-EC', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(valor);
  }, []);

  const validarCapital = useCallback((valor, limite = limiteMonto) => {
    const num = parseFloat(valor);
    if (!valor) return null;
    if (num < 100) return 'Monto mínimo: $100';
    if (limite && num > limite) return `Monto máximo permitido: $${limite.toLocaleString('es-EC')}`;
    if (num > 10000000) return 'Monto máximo: $10,000,000';
    return null;
  }, [limiteMonto]);

  const getMeses = useCallback((valor, freq) => {
    const num = parseInt(valor);
    if (isNaN(num)) return 0;
    switch (freq) {
      case 'semanal': return num / 4;
      case 'quincenal': return num / 2;
      case 'mensual': return num;
      case 'bimestral': return num * 2;
      case 'trimestral': return num * 3;
      case 'semestral': return num * 6;
      case 'anual': return num * 12;
      default: return num;
    }
  }, []);

  const validarPeriodos = useCallback((valor, freq = frecuencia, limite = limitePlazo) => {
    const num = parseInt(valor);
    if (!valor) return null;
    if (num < 1) return 'Mínimo 1 periodo';
    if (num > 360) return 'Máximo 360 periodos (30 años)';
    
    if (limite) {
      const meses = getMeses(valor, freq);
      if (meses > limite) {
        return `El plazo máximo de esta oferta es de ${limite} meses.`;
      }
    }
    return null;
  }, [frecuencia, limitePlazo, getMeses]);

  const validarTasa = useCallback((valor) => {
    const num = parseFloat(valor);
    if (!valor) return null;
    if (num < 0) return 'La tasa no puede ser negativa';
    if (num > 100) return 'La tasa máxima es 100%';
    return null;
  }, []);

  const validarGracia = useCallback((valor) => {
    const num = parseInt(valor);
    if (!valor) return null;
    if (num < 0) return 'No puede ser negativo';
    if (num > 12) return 'Máximo 12 periodos de gracia';
    return null;
  }, []);

  const datosGrafica = useMemo(() => {
    if (!resultado) return [];
    return resultado.frances.tabla.map((filaF, index) => ({
      periodo: `P${filaF.periodo}`, 
      frances: filaF.cuota, 
      aleman: resultado.aleman.tabla[index] ? resultado.aleman.tabla[index].cuota : 0 
    }));
  }, [resultado]);

  const filasVisiblesTabla = useMemo(() => {
    if (!resultado) return [];
    return resultado[tablaActiva].tabla.slice(0, filasVisibles);
  }, [resultado, tablaActiva, filasVisibles]);

  const buscarBancosApi = useCallback(async () => {
    setBuscandoBancos(true);
    setErrorBusqueda(null); 
    try {
      const params = new URLSearchParams();
      if (busquedaTipo) params.append('categoria', busquedaTipo);
      if (busquedaMonto) params.append('monto', busquedaMonto);
      if (busquedaPlazo) params.append('plazo', busquedaPlazo);
      
      const url = `${API_URL}/api/tasas/buscar?${params.toString()}`;
      const respuesta = await fetch(url);
      
      if (respuesta.ok) {
        const datos = await respuesta.json();
        setBancosEncontrados(datos);
        if(datos.length === 0) {
            setErrorBusqueda("No encontramos productos que coincidan con tu búsqueda. Intenta ajustar los filtros.");
        }
      } else {
        setErrorBusqueda(`Error del servidor: Código ${respuesta.status}`);
      }
    } catch (error) {
      setErrorBusqueda(`Error de conexión: ${error.message}`);
    }
    setBuscandoBancos(false);
  }, [busquedaMonto, busquedaPlazo, busquedaTipo]);

  const seleccionarTasa = useCallback((banco) => {
    if (!banco.tasa_interes_anual || isNaN(Number(banco.tasa_interes_anual)) || Number(banco.tasa_interes_anual) <= 0 || (banco.tasa_tipo && banco.tasa_tipo !== 'numeric')) {
      alert("Este producto financiero no dispone de una tasa de interés numérica para simulación amortizada. Consulta 'Más info' en su portal oficial.");
      return;
    }
    setTasa(banco.tasa_interes_anual);
    
    // Import values from the offer if they exist
    if (banco.monto_maximo) {
      setCapital(banco.monto_maximo.toString());
      setLimiteMonto(banco.monto_maximo);
      setErrorCapital(null);
    } else if (busquedaMonto) {
      setCapital(busquedaMonto);
      setLimiteMonto(null);
      setErrorCapital(null);
    } else {
      setLimiteMonto(null);
      setErrorCapital(null);
    }

    if (banco.plazo_maximo) {
      setPeriodos(banco.plazo_maximo.toString());
      setLimitePlazo(banco.plazo_maximo);
      setErrorPeriodos(null);
      setFrecuencia('mensual'); 
    } else if (busquedaPlazo) {
      setPeriodos(busquedaPlazo);
      setLimitePlazo(null);
      setErrorPeriodos(null);
      setFrecuencia('mensual'); 
    } else {
      setLimitePlazo(null);
      setErrorPeriodos(null);
      setFrecuencia('mensual'); 
    }

    setBancoSeleccionado(banco);
    setVistaActiva('manual');
    window.scrollTo({ top: 0, behavior: 'smooth' }); 
  }, [busquedaMonto, busquedaPlazo]);

  const exportarExcel = useCallback(() => {
    if (!resultado) return;
    
    let csvContent = "REPORTE DE SIMULACION FINANCIERA COMPARATIVA\n\n";
    csvContent += `Capital Inicial Solicitado,${resultado.parametros.capital_inicial}\n`;
    csvContent += `Tasa Nominal Anual (TNA),${resultado.parametros.tasa_anual_aplicada}%\n`;
    csvContent += `Plazo Neto de Amortizacion,${resultado.parametros.periodos_amortizacion} periodos\n\n`;
    
    csvContent += `PROYECCION SISTEMA FRANCES,${resultado.frances.total_pagar}\n`;
    csvContent += `PROYECCION SISTEMA ALEMAN,${resultado.aleman.total_pagar}\n`;
    csvContent += `Ahorro Sistema Aleman,${Math.round((resultado.frances.total_pagar - resultado.aleman.total_pagar) * 100) / 100}\n\n`;
    
    csvContent += `TABLA DE AMORTIZACION (${tablaActiva.toUpperCase()})\n`;
    csvContent += "Periodo,Estado,Cuota Total,Interes,Abono Capital,Saldo Restante\n";
    
    resultado[tablaActiva].tabla.forEach(fila => {
      csvContent += `${fila.periodo},${fila.tipo},${fila.cuota},${fila.interes},${fila.amortizacion},${fila.saldo}\n`;
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Simulacion_${resultado.parametros.capital_inicial}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [resultado, tablaActiva]);

  const calcularAmortizacion = useCallback(async (e) => {
    e.preventDefault();
    
    const errCapital = validarCapital(capital);
    const errPeriodos = validarPeriodos(periodos);
    const errTasa = validarTasa(tasa);
    const errGracia = validarGracia(gracia);
    
    setErrorCapital(errCapital);
    setErrorPeriodos(errPeriodos);
    setErrorTasa(errTasa);
    setErrorGracia(errGracia);
    
    if (errCapital || errPeriodos || errTasa || errGracia) return;
    
    setCargando(true);
    try {
      const url = `${API_URL}/api/calcular?capital=${capital}&periodos=${periodos}&tasa=${tasa}&gracia=${gracia}&frecuencia=${frecuencia}`;
      const respuesta = await fetch(url);
      const datos = await respuesta.json();
      if (respuesta.ok) { 
        setResultado(datos); 
        setTablaActiva('frances');
        setFilasVisibles(50);
      } else {
        setErrorBusqueda("Error en la proyección: " + (datos.error || datos.detalles || 'Error desconocido'));
      }
    } catch (error) { 
      setErrorBusqueda("Error de conexión: " + error.message);
    }
    setCargando(false);
  }, [capital, periodos, tasa, gracia, frecuencia, validarCapital, validarPeriodos, validarTasa, validarGracia]);

  useEffect(() => {
    if (vistaActiva !== 'buscador') return;
    
    const timer = setTimeout(() => {
      if (busquedaMonto || busquedaPlazo || busquedaTipo) {
        buscarBancosApi();
      }
    }, 500);
    
    return () => clearTimeout(timer);
  }, [busquedaMonto, busquedaPlazo, busquedaTipo, vistaActiva, buscarBancosApi]);

  const cargarMasFilas = () => {
    setFilasVisibles(prev => prev + 50);
  };

  return (
    <div className={`min-h-screen font-sans relative overflow-hidden transition-colors duration-500 bg-transparent text-black dark:text-white`} style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
      
      {/* Contenido principal */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <DynamicGalaxy isDarkMode={temaOscuro} />
      </div>
      <div className="relative z-10">
        {/* NavBar */}
        <nav className={`transition-colors duration-500 bg-transparent`}>
          <div className="max-w-7xl mx-auto px-8 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold shadow-lg overflow-hidden bg-black dark:bg-white text-white dark:text-black`}>
                <img 
                  src="/logo.png" 
                  alt="C" 
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.parentElement.innerText = 'C';
                  }}
                />
              </div>
              <span className={`text-xl font-bold tracking-tight text-gray-900 tracking-tight dark:text-white`}>
                Credi Matcher
              </span>
            </div>
            
            <div className="flex items-center gap-6">
              <button 
                onClick={() => setVistaActiva('manual')}
                className={`px-5 py-2 rounded-xl font-semibold transition-all ${
                  vistaActiva === 'manual' 
                    ? 'bg-gray-900 text-white shadow-lg dark:bg-white dark:text-gray-900 dark:shadow-lg'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-white dark:bg-gray-900 dark:text-gray-300 dark:hover:text-white dark:hover:bg-white/10'
                }`}
              >
                🛠️ Simulador Manual
              </button>
              <button 
                onClick={() => setVistaActiva('buscador')}
                className={`px-5 py-2 rounded-xl font-semibold transition-all ${
                  vistaActiva === 'buscador' 
                    ? 'bg-gray-900 text-white shadow-lg dark:bg-white dark:text-gray-900 dark:shadow-lg'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-white dark:bg-gray-900 dark:text-gray-300 dark:hover:text-white dark:hover:bg-white/10'
                }`}
              >
                🔍 Matchmaker IA
              </button>
            </div>
          </div>
        </nav>

        {/* Hero Section */}
        <div className="max-w-7xl mx-auto px-8 py-16">
          <div className="text-center mb-12">
            
            <h1 className={`text-5xl md:text-7xl font-medium mb-4 leading-tight tracking-tighter text-black dark:text-white`}>
              {vistaActiva === 'manual' ? 'Simula tu Crédito' : 'Encuentra la Mejor Tasa'}
            </h1>
            <p className={`text-xl max-w-2xl mx-auto text-gray-600 dark:text-gray-400`}>
              {vistaActiva === 'manual' 
                ? 'Calcula cuotas, intereses y compara sistemas de amortización con precisión profesional.'
                : 'Nuestro IA analiza los tarifarios bancarios para encontrar las mejores opciones para ti.'}
            </p>
          </div>

          {/* Error global */}
          {errorBusqueda && (
            <div className={`max-w-4xl mx-auto mb-8 border rounded-2xl p-6 bg-gray-100/80 border-gray-300 text-gray-800 shadow-lg dark:bg-gray-800/80 dark:border-gray-600 dark:text-gray-200`}>
              <div className="flex items-start gap-3">
                <svg className="w-6 h-6 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <div>
                  <h3 className="font-bold mb-1">Error</h3>
                  <p>{errorBusqueda}</p>
                </div>
              </div>
            </div>
          )}

          {/* Vista Manual */}
          {vistaActiva === 'manual' && (
            <div className="space-y-8">
              {/* Info de Oferta Seleccionada */}
              {bancoSeleccionado && (
                <div className={`max-w-5xl mx-auto rounded-2xl p-8 border bg-gray-50 border-gray-200 dark:bg-gray-950 dark:border-gray-800 shadow-sm flex flex-col md:flex-row gap-8 items-start transition-all`}>
                  <div className="flex-1 space-y-4">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gray-200 text-gray-800 dark:bg-gray-800 dark:text-gray-200 text-xs font-bold uppercase tracking-widest">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Oferta Aplicada
                    </div>
                    <div>
                      <h3 className="text-3xl font-bold text-gray-900 dark:text-white tracking-tight">
                        {bancoSeleccionado.banco_nombre}
                      </h3>
                      <p className="text-lg text-gray-600 dark:text-gray-400 font-medium mt-1">
                        {bancoSeleccionado.nombre_comercial} <span className="text-gray-400 dark:text-gray-600 mx-2">•</span> <span className="capitalize">{bancoSeleccionado.categoria_estandarizada}</span>
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex-1 w-full p-5 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm relative overflow-hidden group">
                    <div className="absolute top-0 left-0 w-1 h-full bg-black dark:bg-white"></div>
                    <h4 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider mb-2 flex items-center gap-2">
                      <svg className="w-4 h-4 text-gray-500 dark:text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Requisitos y Condiciones
                    </h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed italic">
                      "{bancoSeleccionado.condiciones_especiales || 'No existen condiciones especiales registradas para esta oferta. Acércate a tu agencia más cercana para mayor información.'}"
                    </p>
                  </div>
                </div>
              )}

              {/* Formulario */}
              <div className={`max-w-5xl mx-auto rounded-2xl shadow-sm p-8 transition-all duration-500 bg-white dark:bg-gray-900  border border-gray-200 dark:border-gray-800 shadow-sm  dark:bg-gray-900`}>
                <form onSubmit={calcularAmortizacion} className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <label className={`text-sm font-semibold mb-2 block text-gray-700 dark:text-gray-300`}>Capital ($)</label>
                    <input 
                      type="text" 
                      value={formatearMoneda(capital)}
                      onChange={(e) => {
                        const soloNumeros = e.target.value.replace(/[^0-9]/g, '');
                        setCapital(soloNumeros);
                        setErrorCapital(validarCapital(soloNumeros));
                      }}
                      required 
                      className={`w-full p-4 border-2 rounded-xl outline-none font-bold text-lg transition-all bg-white dark:bg-gray-900  border-gray-200 dark:border-gray-800 focus:ring-2 focus:ring-gray-400 focus:border-gray-400 text-gray-900 shadow-inner dark:bg-gray-950 dark:border-gray-800 dark:focus:ring-2 dark:focus:ring-gray-500 dark:focus:border-gray-500 dark:text-gray-100`} 
                    />
                    {errorCapital && <p className="text-gray-500 dark:text-gray-400 text-xs mt-1 font-medium">{errorCapital}</p>}
                  </div>
                  
                  <div>
                    <label className={`text-sm font-semibold mb-2 block text-gray-700 dark:text-gray-300`}>Frecuencia</label>
                    <select 
                      value={frecuencia} 
                      onChange={(e) => {
                        const nuevaFrecuencia = e.target.value;
                        setFrecuencia(nuevaFrecuencia);
                        setErrorPeriodos(validarPeriodos(periodos, nuevaFrecuencia, limitePlazo));
                      }} 
                      className={`w-full p-4 border-2 rounded-xl outline-none font-bold text-lg cursor-pointer transition-all bg-white dark:bg-gray-900  border-gray-200 dark:border-gray-800 focus:ring-2 focus:ring-gray-400 focus:border-gray-400 text-gray-900 shadow-inner dark:bg-gray-950 dark:border-gray-800 dark:focus:ring-2 dark:focus:ring-gray-500 dark:focus:border-gray-500 dark:text-gray-100`}
                    >
                      <option value="semanal">Semanal</option>
                      <option value="quincenal">Quincenal</option>
                      <option value="mensual">Mensual</option>
                      <option value="bimestral">Bimestral</option>
                      <option value="trimestral">Trimestral</option>
                      <option value="semestral">Semestral</option>
                      <option value="anual">Anual</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className={`text-sm font-semibold mb-2 block text-gray-700 dark:text-gray-300`}>Tasa Anual (%)</label>
                    <input 
                      type="number" 
                      step="any" 
                      value={tasa} 
                      onChange={(e) => {
                        setTasa(e.target.value);
                        setErrorTasa(validarTasa(e.target.value));
                      }}
                      required 
                      className={`w-full p-4 border-2 rounded-xl outline-none font-bold text-lg transition-all bg-white dark:bg-gray-900  border-gray-200 dark:border-gray-800 focus:ring-2 focus:ring-gray-400 focus:border-gray-400 text-gray-900 shadow-inner dark:bg-gray-950 dark:border-gray-800 dark:focus:ring-2 dark:focus:ring-gray-500 dark:focus:border-gray-500 dark:text-gray-100`} 
                    />
                    {errorTasa && <p className="text-gray-500 dark:text-gray-400 text-xs mt-1 font-medium">{errorTasa}</p>}
                  </div>
                  
                  <div>
                    <label className={`text-sm font-semibold mb-2 block text-gray-700 dark:text-gray-300`}>Plazo ({nombresPeriodos[frecuencia]})</label>
                    <input 
                      type="number" 
                      value={periodos} 
                      onChange={(e) => {
                        setPeriodos(e.target.value);
                        setErrorPeriodos(validarPeriodos(e.target.value));
                      }}
                      required 
                      className={`w-full p-4 border-2 rounded-xl outline-none font-bold text-lg transition-all bg-white dark:bg-gray-900  border-gray-200 dark:border-gray-800 focus:ring-2 focus:ring-gray-400 focus:border-gray-400 text-gray-900 shadow-inner dark:bg-gray-950 dark:border-gray-800 dark:focus:ring-2 dark:focus:ring-gray-500 dark:focus:border-gray-500 dark:text-gray-100`} 
                    />
                    {errorPeriodos && <p className="text-gray-500 dark:text-gray-400 text-xs mt-1 font-medium">{errorPeriodos}</p>}
                  </div>
                  
                  <div>
                    <label className={`text-sm font-semibold mb-2 block text-gray-700 dark:text-gray-300`}>Gracia ({nombresPeriodos[frecuencia]})</label>
                    <input 
                      type="number" 
                      value={gracia} 
                      onChange={(e) => {
                        setGracia(e.target.value);
                        setErrorGracia(validarGracia(e.target.value));
                      }}
                      min="0" 
                      className={`w-full p-4 border-2 rounded-xl outline-none font-bold text-lg transition-all bg-gray-50 border-gray-300 focus:ring-2 focus:ring-gray-400 focus:border-gray-400 text-gray-700 shadow-inner dark:bg-gray-950 dark:border-gray-700 dark:focus:ring-2 dark:focus:ring-gray-500 dark:focus:border-gray-500 dark:text-gray-300`} 
                    />
                    {errorGracia && <p className="text-gray-500 dark:text-gray-400 text-xs mt-1 font-medium">{errorGracia}</p>}
                  </div>
                  
                  <button 
                    type="submit" 
                    disabled={cargando} 
                    className={`w-full font-bold py-4 px-6 rounded-xl transition-all transform hover:-translate-y-0.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed bg-gray-900 hover:bg-gray-800 text-white shadow-lg dark:bg-white dark:hover:bg-gray-200 dark:text-gray-900 dark:shadow-lg`}
                  >
                    {cargando ? 'Calculando...' : 'Calcular Simulación'}
                  </button>
                </form>
              </div>

              {/* Resultados */}
              {resultado && (
                <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div className="relative w-full group" style={{ perspective: '1000px' }}>
                    <div className={`w-full transition-transform duration-700 [transform-style:preserve-3d] ${flipFrances ? '[transform:rotateY(180deg)]' : ''}`}>
                      
                      {/* Frente (Relative para definir altura) */}
                      <div className={`relative w-full [backface-visibility:hidden] rounded-2xl p-8 shadow-sm transition-all duration-500 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800`}>
                        <div className="flex items-start justify-between mb-6">
                          <div>
                            <h3 className={`text-lg font-semibold mb-1 text-gray-700 dark:text-gray-400`}>Sistema Francés</h3>
                            <p className="text-xs text-gray-400 uppercase tracking-wide">Cuota Fija</p>
                          </div>
                          <div 
                            className={`p-3 rounded-full bg-gray-100 dark:bg-gray-800 shadow-md cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors`}
                            onMouseEnter={() => setFlipFrances(true)}
                            onClick={() => setFlipFrances(true)}
                            title="¿Cómo funciona?"
                          >
                            <svg className="w-6 h-6 text-gray-600 dark:text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                          </div>
                        </div>
                        <div className="space-y-4">
                          <div>
                            <p className={`text-sm mb-1 text-gray-600 dark:text-gray-500`}>Pago por periodo</p>
                            <p className={`text-3xl font-bold text-gray-900 tracking-tight dark:text-gray-100`}>
                              ${resultado.frances.cuota_regular}
                            </p>
                          </div>
                          <div className={`pt-4 border-t border-gray-200/50 dark:border-gray-800`}>
                            <p className={`text-sm mb-1 text-gray-600 dark:text-gray-500`}>Total a pagar</p>
                            <p className={`text-4xl font-bold text-gray-900 tracking-tight dark:text-gray-100`}>
                              ${resultado.frances.total_pagar}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Reverso (Absolute, se ajusta al frente) */}
                      <div 
                        className={`absolute inset-0 w-full h-full [backface-visibility:hidden] [transform:rotateY(180deg)] rounded-2xl p-8 shadow-sm transition-all duration-500 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 flex flex-col justify-center items-center text-center cursor-pointer`}
                        onMouseLeave={() => setFlipFrances(false)}
                        onClick={() => setFlipFrances(false)}
                      >
                        <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mb-4 dark:bg-blue-900/30 dark:text-blue-400">
                          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </div>
                        <h3 className="font-bold text-gray-900 dark:text-white mb-2 text-xl">¿Qué es el Sistema Francés?</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                          En este sistema, <strong>todas tus cuotas son exactamente iguales</strong> de principio a fin. 
                          Al inicio pagas más intereses que capital, y al final es al revés. Es ideal si buscas estabilidad y saber exactamente cuánto vas a pagar cada mes.
                        </p>
                        <p className="text-xs text-gray-400 mt-4 font-medium uppercase tracking-widest">(Click para volver)</p>
                      </div>

                    </div>
                  </div>

                  <div className="relative w-full group" style={{ perspective: '1000px' }}>
                    <div className={`w-full transition-transform duration-700 [transform-style:preserve-3d] ${flipAleman ? '[transform:rotateY(180deg)]' : ''}`}>
                      
                      {/* Frente (Relative para definir altura) */}
                      <div className={`relative w-full [backface-visibility:hidden] rounded-2xl p-8 shadow-sm transition-all duration-500 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800`}>
                        <div className="flex items-start justify-between mb-6">
                          <div>
                            <h3 className={`text-lg font-semibold mb-1 text-gray-700 dark:text-gray-400`}>Sistema Alemán</h3>
                            <p className="text-xs text-gray-400 uppercase tracking-wide">Cuota Variable</p>
                          </div>
                          <div 
                            className={`p-3 rounded-full bg-gray-100 dark:bg-gray-800 shadow-md cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors`}
                            onMouseEnter={() => setFlipAleman(true)}
                            onClick={() => setFlipAleman(true)}
                            title="¿Cómo funciona?"
                          >
                            <svg className="w-6 h-6 text-gray-600 dark:text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                          </div>
                        </div>
                        <div className="space-y-4">
                          <div>
                            <p className={`text-sm mb-1 text-gray-600 dark:text-gray-500`}>Rango de Cuotas</p>
                            <p className={`text-2xl font-bold text-gray-900 tracking-tight dark:text-gray-100`}>
                              ${resultado.aleman.primera_cuota} → ${resultado.aleman.ultima_cuota}
                            </p>
                          </div>
                          <div className={`pt-4 border-t border-gray-200/50 dark:border-gray-800`}>
                            <p className={`text-sm mb-1 text-gray-600 dark:text-gray-500`}>Total a pagar</p>
                            <p className={`text-4xl font-bold text-gray-900 tracking-tight dark:text-gray-100`}>
                              ${resultado.aleman.total_pagar}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Reverso (Absolute) */}
                      <div 
                        className={`absolute inset-0 w-full h-full [backface-visibility:hidden] [transform:rotateY(180deg)] rounded-2xl p-8 shadow-sm transition-all duration-500 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 flex flex-col justify-center items-center text-center cursor-pointer`}
                        onMouseLeave={() => setFlipAleman(false)}
                        onClick={() => setFlipAleman(false)}
                      >
                        <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mb-4 dark:bg-emerald-900/30 dark:text-emerald-400">
                          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </div>
                        <h3 className="font-bold text-gray-900 dark:text-white mb-2 text-xl">¿Qué es el Sistema Alemán?</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                          En este sistema, <strong>las cuotas van bajando</strong> cada mes. 
                          Empiezas pagando una cuota más alta, pero el abono al capital es fijo. Esto hace que pagues menos intereses en total al final del crédito.
                        </p>
                        <p className="text-xs text-gray-400 mt-4 font-medium uppercase tracking-widest">(Click para volver)</p>
                      </div>
                    </div>
                  </div>

                  <div className="relative w-full group" style={{ perspective: '1000px' }}>
                    <div className={`w-full transition-transform duration-700 [transform-style:preserve-3d] ${flipAhorro ? '[transform:rotateY(180deg)]' : ''}`}>
                      {/* Frente */}
                      <div className={`relative w-full [backface-visibility:hidden] bg-gray-900 dark:bg-white rounded-2xl p-8 shadow-sm text-white dark:text-gray-900`}>
                        <div className="flex items-start justify-between mb-6">
                          <div>
                            <h3 className="text-lg font-semibold text-gray-300 dark:text-gray-600 mb-1">Ahorro Total</h3>
                            <p className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-wide">Sistema Alemán vs Francés</p>
                          </div>
                          <div 
                            className="bg-white dark:bg-gray-900 p-3 rounded-full cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors"
                            onMouseEnter={() => setFlipAhorro(true)}
                            onClick={() => setFlipAhorro(true)}
                            title="¿De dónde sale este valor?"
                          >
                            <svg className="w-6 h-6 text-gray-900 dark:text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08-.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                          </div>
                        </div>
                        <div className="space-y-4">
                          <div>
                            <p className="text-sm text-gray-300 dark:text-gray-500 mb-1">Diferencia</p>
                            <p className="text-5xl font-bold">${Math.round((resultado.frances.total_pagar - resultado.aleman.total_pagar) * 100) / 100}</p>
                          </div>
                          <div className="pt-4 border-t border-white/20 dark:border-gray-200">
                            <p className="text-sm text-gray-300 dark:text-gray-500">El sistema alemán te ahorra dinero en intereses totales</p>
                          </div>
                        </div>
                      </div>
                      
                      {/* Reverso */}
                      <div 
                        className={`absolute inset-0 w-full h-full [backface-visibility:hidden] [transform:rotateY(180deg)] rounded-2xl p-8 shadow-sm transition-all duration-500 bg-gray-800 dark:bg-gray-100 border border-gray-700 dark:border-gray-300 flex flex-col justify-center items-center text-center cursor-pointer text-white dark:text-gray-900`}
                        onMouseLeave={() => setFlipAhorro(false)}
                        onClick={() => setFlipAhorro(false)}
                      >
                        <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mb-4 dark:bg-emerald-900/30 dark:text-emerald-400">
                          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08-.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </div>
                        <h3 className="font-bold mb-2 text-xl">¿De dónde sale este valor?</h3>
                        <p className="text-sm text-gray-300 dark:text-gray-700 leading-relaxed">
                          Este número es simplemente la resta matemática entre el total a pagar del Sistema Francés menos el total a pagar del Sistema Alemán. 
                          Muestra la cantidad exacta de dinero (en puro interés) que te ahorras si optas por pagar cuotas más altas al principio.
                        </p>
                        <p className="text-xs text-gray-400 mt-4 font-medium uppercase tracking-widest">(Click para volver)</p>
                      </div>
                    </div>
                  </div>
                  <div className="lg:col-span-2 relative w-full group" style={{ perspective: '1000px' }}>
                    <div className={`w-full h-full transition-transform duration-700 [transform-style:preserve-3d] ${flipTendencia ? '[transform:rotateY(180deg)]' : ''}`}>
                      {/* Frente */}
                      <div className={`relative w-full h-full [backface-visibility:hidden] rounded-2xl p-8 shadow-sm transition-all duration-500 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800`}>
                        <div className="flex items-center justify-between mb-6">
                          <div>
                            <h3 className={`text-lg font-semibold mb-1 text-gray-900 tracking-tight dark:text-gray-100 flex items-center gap-2`}>
                              Tendencia de Pagos
                              <div 
                                className={`p-1.5 rounded-full bg-gray-100 dark:bg-gray-800 shadow-sm cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors ml-2`}
                                onMouseEnter={() => setFlipTendencia(true)}
                                onClick={() => setFlipTendencia(true)}
                                title="¿Cómo leer este gráfico?"
                              >
                                <svg className="w-4 h-4 text-gray-600 dark:text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                              </div>
                            </h3>
                            <p className={`text-sm text-gray-600 dark:text-gray-500`}>Comparación de cuotas entre sistemas</p>
                          </div>
                          <div className="flex items-center gap-4 text-sm">
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 bg-gray-900 dark:bg-white rounded-full"></div>
                              <span className={`font-medium text-gray-700 dark:text-gray-400`}>Francés</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 bg-gray-400 dark:bg-gray-500 rounded-full"></div>
                              <span className={`font-medium text-gray-700 dark:text-gray-400`}>Alemán</span>
                            </div>
                          </div>
                        </div>
                        <div className="h-80">
                          <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={datosGrafica} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                              <XAxis dataKey="periodo" stroke="var(--chart-text)" fontSize={12} tickLine={false} axisLine={false} />
                              <YAxis stroke="var(--chart-text)" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v}`} />
                              <Tooltip 
                                contentStyle={{ 
                                  backgroundColor: 'var(--chart-tooltip-bg)', 
                                  borderColor: 'var(--chart-grid)', 
                                  borderRadius: '12px', 
                                  boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
                                  backdropFilter: 'blur(10px)'
                                }} 
                                itemStyle={{ color: 'var(--chart-text-bold)', fontWeight: 'bold' }} 
                                formatter={(value) => [`$${value}`, undefined]} 
                              />
                              <Line type="monotone" dataKey="frances" name="Francés" stroke="#374151" strokeWidth={3} dot={false} activeDot={{ r: 6, fill: '#374151' }} />
                              <Line type="monotone" dataKey="aleman" name="Alemán" stroke="#9ca3af" strokeWidth={3} dot={false} activeDot={{ r: 6, fill: '#9ca3af' }} />
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                      
                      {/* Reverso */}
                      <div 
                        className={`absolute inset-0 w-full h-full [backface-visibility:hidden] [transform:rotateY(180deg)] rounded-2xl p-8 shadow-sm transition-all duration-500 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 flex flex-col justify-center items-center text-center cursor-pointer`}
                        onMouseLeave={() => setFlipTendencia(false)}
                        onClick={() => setFlipTendencia(false)}
                      >
                        <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mb-4 dark:bg-blue-900/30 dark:text-blue-400">
                          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
                          </svg>
                        </div>
                        <h3 className="font-bold text-gray-900 dark:text-white mb-2 text-xl">¿Cómo interpretar este gráfico?</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed max-w-lg">
                          La línea horizontal (Francés) demuestra que tus cuotas no cambiarán nunca. <br/><br/>
                          La línea que baja (Alemán) muestra cómo empieza costando más (arriba del Francés), pero a medida que avanzas en el tiempo la cuota disminuye hasta ser más barata. La <strong>intersección</strong> es el punto en el que el Alemán se vuelve mejor opción para tu bolsillo mensual.
                        </p>
                        <p className="text-xs text-gray-400 mt-4 font-medium uppercase tracking-widest">(Click para volver)</p>
                      </div>
                    </div>
                  </div>

                  <div className="relative w-full group" style={{ perspective: '1000px' }}>
                    <div className={`w-full h-full transition-transform duration-700 [transform-style:preserve-3d] ${flipExportar ? '[transform:rotateY(180deg)]' : ''}`}>
                      {/* Frente */}
                      <div className={`relative h-full w-full rounded-2xl p-8 shadow-sm flex flex-col items-center justify-center transition-all duration-500 bg-white dark:bg-gray-900 [backface-visibility:hidden] border border-gray-200 dark:border-gray-800`}>
                        <div 
                          className={`absolute top-4 right-4 p-2 rounded-full bg-gray-100 dark:bg-gray-800 shadow-sm cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors`}
                          onMouseEnter={() => setFlipExportar(true)}
                          onClick={() => setFlipExportar(true)}
                          title="¿Para qué sirve descargar el CSV?"
                        >
                          <svg className="w-5 h-5 text-gray-600 dark:text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </div>
                        
                        <div className={`p-4 rounded-full mb-4 bg-gray-100 dark:bg-gray-800 shadow-md`}>
                          <svg className="w-8 h-8 text-gray-600 dark:text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                          </svg>
                        </div>
                        <h3 className={`text-lg font-semibold mb-2 text-gray-900 tracking-tight dark:text-gray-100`}>
                          Exportar Reporte
                        </h3>
                        <p className={`text-sm text-center mb-4 text-gray-600 dark:text-gray-500`}>
                          Descarga tu simulación en formato CSV
                        </p>
                        <button 
                          onClick={exportarExcel}
                          className={`w-full font-bold py-3 px-6 rounded-xl transition-all shadow-lg bg-gray-900 hover:bg-gray-800 text-white dark:bg-white dark:hover:bg-gray-200 dark:text-gray-900`}
                        >
                          📊 Descargar CSV
                        </button>
                      </div>
                      
                      {/* Reverso */}
                      <div 
                        className={`absolute inset-0 w-full h-full [backface-visibility:hidden] [transform:rotateY(180deg)] rounded-2xl p-8 shadow-sm transition-all duration-500 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 flex flex-col justify-center items-center text-center cursor-pointer`}
                        onMouseLeave={() => setFlipExportar(false)}
                        onClick={() => setFlipExportar(false)}
                      >
                        <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mb-4 dark:bg-emerald-900/30 dark:text-emerald-400">
                          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                        </div>
                        <h3 className="font-bold text-gray-900 dark:text-white mb-2 text-xl">¿Para qué sirve?</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                          El archivo CSV te permite abrir los resultados directamente en <strong>Excel, Google Sheets o Numbers</strong>. 
                          Es muy útil si deseas analizar los datos más a fondo, guardarlos en tu computadora o enviarlos a tu asesor financiero.
                        </p>
                        <p className="text-xs text-gray-400 mt-4 font-medium uppercase tracking-widest">(Click para volver)</p>
                      </div>
                    </div>
                  </div>

                  <div className={`lg:col-span-3 rounded-2xl shadow-sm overflow-hidden transition-all duration-500 bg-white dark:bg-gray-900  border border-gray-200 dark:border-gray-800 shadow-sm dark:bg-gray-900`}>
                    <div className={`flex items-center p-4 bg-white dark:bg-gray-900  dark:bg-gray-950`}>
                      <button 
                        onClick={() => setTablaActiva('frances')} 
                        className={`flex-1 py-3 text-sm font-bold uppercase tracking-wider transition-colors rounded-full ${
                          tablaActiva === 'frances' 
                            ? 'bg-gray-900 text-white shadow-md dark:bg-white dark:text-gray-900 dark:shadow-md'
                            : 'text-gray-600 hover:bg-gray-100 dark:text-gray-500 dark:hover:bg-gray-800'
                        }`}
                      >
                        Tabla Francesa
                      </button>
                      <button 
                        onClick={() => setTablaActiva('aleman')} 
                        className={`flex-1 py-3 text-sm font-bold uppercase tracking-wider transition-colors rounded-full ${
                          tablaActiva === 'aleman' 
                            ? 'bg-gray-900 text-white shadow-md dark:bg-white dark:text-gray-900 dark:shadow-md'
                            : 'text-gray-600 hover:bg-gray-100 dark:text-gray-500 dark:hover:bg-gray-800'
                        }`}
                      >
                        Tabla Alemana
                      </button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead>
                          <tr className={`border-b bg-white dark:bg-gray-900 border-gray-200/50 dark:bg-gray-950 dark:border-gray-800 text-gray-500 text-xs font-bold uppercase tracking-wider`}>
                            <th className="p-4">Periodo</th>
                            <th className="p-4">Estado</th>
                            <th className="p-4">Cuota Total</th>
                            <th className="p-4">Interés</th>
                            <th className="p-4">Abono Capital</th>
                            <th className="p-4">Saldo Restante</th>
                          </tr>
                        </thead>
                        <tbody className={`text-sm divide-y divide-gray-200/50 dark:divide-gray-800`}>
                          {filasVisiblesTabla.map((fila) => (
                            <FilaTabla key={fila.periodo} fila={fila} tablaActiva={tablaActiva}  />
                          ))}
                        </tbody>
                      </table>
                      {resultado && resultado[tablaActiva].tabla.length > filasVisibles && (
                        <div className={`p-4 text-center bg-white dark:bg-gray-900 border-t border-gray-200/50 dark:bg-gray-950 dark:border-t dark:border-gray-800`}>
                          <button 
                            onClick={cargarMasFilas}
                            className={`font-bold py-2 px-6 rounded-xl transition-colors cursor-pointer bg-gray-900 hover:bg-gray-800 text-white shadow-md dark:bg-white dark:hover:bg-gray-200 dark:text-gray-900`}
                          >
                            Cargar más ({resultado[tablaActiva].tabla.length - filasVisibles} restantes)
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Vista Buscador */}
          {vistaActiva === 'buscador' && (
            <div className="space-y-8">
              <div className={`max-w-5xl mx-auto rounded-2xl shadow-sm p-8 transition-all duration-500 bg-white dark:bg-gray-900  border border-gray-200 dark:border-gray-800 shadow-sm  dark:bg-gray-900`}>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  <div>
                    <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
                      Monto Requerido ($)
                      <span className="group relative">
                        <svg className="w-4 h-4 text-gray-400 cursor-help" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span className="invisible group-hover:visible absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900 text-white text-xs rounded whitespace-nowrap z-50">
                          Cantidad que necesitas financiar
                        </span>
                      </span>
                    </label>
                    <input 
                      type="text" 
                      placeholder="Ej. 10000" 
                      value={formatearMoneda(busquedaMonto)}
                      onChange={(e) => {
                        const soloNumeros = e.target.value.replace(/[^0-9]/g, '');
                        setBusquedaMonto(soloNumeros);
                      }}
                      className={`w-full p-4 border-2 rounded-xl outline-none font-bold text-lg transition-all bg-white dark:bg-gray-900  border-gray-200 dark:border-gray-800 focus:ring-2 focus:ring-gray-400 focus:border-gray-400 text-gray-900 shadow-inner dark:bg-gray-950 dark:border-gray-800 dark:focus:ring-2 dark:focus:ring-gray-500 dark:focus:border-gray-500 dark:text-gray-100`} 
                    />
                  </div>
                  
                  <div>
                    <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
                      Plazo (Meses)
                      <span className="group relative">
                        <svg className="w-4 h-4 text-gray-400 cursor-help" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span className="invisible group-hover:visible absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900 text-white text-xs rounded whitespace-nowrap z-50">
                          Número de meses para pagar
                        </span>
                      </span>
                    </label>
                    <input 
                      type="number" 
                      placeholder="Ej. 36" 
                      value={busquedaPlazo} 
                      onChange={(e) => setBusquedaPlazo(e.target.value)} 
                      className={`w-full p-4 border-2 rounded-xl outline-none font-bold text-lg transition-all bg-white dark:bg-gray-900  border-gray-200 dark:border-gray-800 focus:ring-2 focus:ring-gray-400 focus:border-gray-400 text-gray-900 shadow-inner dark:bg-gray-950 dark:border-gray-800 dark:focus:ring-2 dark:focus:ring-gray-500 dark:focus:border-gray-500 dark:text-gray-100`} 
                    />
                  </div>
                  
                  <div>
                    <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
                      Categoría
                      <span className="group relative">
                        <svg className="w-4 h-4 text-gray-400 cursor-help" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span className="invisible group-hover:visible absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900 text-white text-xs rounded whitespace-nowrap z-50">
                          Tipo de crédito
                        </span>
                      </span>
                    </label>
                    <select 
                      value={busquedaTipo} 
                      onChange={(e) => setBusquedaTipo(e.target.value)} 
                      className={`w-full p-4 border-2 rounded-xl outline-none font-bold text-lg cursor-pointer transition-all bg-white dark:bg-gray-900  border-gray-200 dark:border-gray-800 focus:ring-2 focus:ring-gray-400 focus:border-gray-400 text-gray-900 shadow-inner dark:bg-gray-950 dark:border-gray-800 dark:focus:ring-2 dark:focus:ring-gray-500 dark:focus:border-gray-500 dark:text-gray-100`}
                    >
                      <option value="">Todas</option>
                      <option value="consumo">Consumo</option>
                      <option value="microcredito">Microcrédito</option>
                      <option value="pyme">PYME</option>
                      <option value="hipotecario">Hipotecario</option>
                      <option value="vehicular">Vehicular</option>
                      <option value="educativo">Educativo</option>
                      <option value="inversion">Inversión</option>
                    </select>
                  </div>
                  
                  <div className="flex items-end">
                    <button 
                      type="button" 
                      onClick={buscarBancosApi} 
                      disabled={buscandoBancos} 
                      className={`w-full font-bold py-4 px-6 rounded-xl transition-all transform hover:-translate-y-0.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed bg-gray-900 hover:bg-gray-800 text-white shadow-lg dark:bg-white dark:hover:bg-gray-200 dark:text-gray-900 dark:shadow-lg`}
                    >
                      {buscandoBancos ? 'Buscando...' : '🔍 Buscar'}
                    </button>
                  </div>
                </div>
              </div>

              {buscandoBancos && (
                <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className={`rounded-2xl p-6 shadow-sm animate-pulse transition-all duration-500 bg-white dark:bg-gray-900  border border-gray-200 dark:border-gray-800 dark:bg-gray-900`}>
                      <div className="flex items-start justify-between mb-4">
                        <div className="space-y-2">
                          <div className={`h-6 w-32 rounded bg-gray-300/50 dark:bg-gray-700`}></div>
                          <div className={`h-4 w-48 rounded bg-gray-300/50 dark:bg-gray-700`}></div>
                        </div>
                        <div className={`h-12 w-12 rounded-full bg-gray-300/50 dark:bg-gray-700`}></div>
                      </div>
                      <div className={`h-4 w-20 rounded-full mb-4 bg-gray-300/50 dark:bg-gray-700`}></div>
                      <div className={`h-24 rounded-2xl mb-4 bg-gray-200/50 dark:bg-gray-800`}></div>
                      <div className="flex items-end justify-between">
                        <div className={`h-10 w-24 rounded bg-gray-300/50 dark:bg-gray-700`}></div>
                        <div className={`h-12 w-32 rounded-full bg-gray-300/50 dark:bg-gray-700`}></div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {!buscandoBancos && bancosEncontrados.length === 0 && !errorBusqueda && (
                <div className={`max-w-2xl mx-auto rounded-2xl p-12 shadow-sm text-center transition-all duration-500 bg-white dark:bg-gray-900  border border-gray-200 dark:border-gray-800 shadow-sm dark:bg-gray-900`}>
                  <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 bg-gray-100 dark:bg-gray-800 shadow-md dark:bg-gray-800`}>
                    <svg className="w-10 h-10 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <h3 className={`text-2xl font-bold mb-2 text-gray-900 tracking-tight dark:text-gray-100`}>
                    No hay resultados
                  </h3>
                  <p className={'text-gray-600 dark:text-gray-500'}>
                    Ajusta los filtros de búsqueda para encontrar productos financieros.
                  </p>
                </div>
              )}

              {!buscandoBancos && bancosEncontrados.length > 0 && (
                <div className="max-w-7xl mx-auto">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className={`text-2xl font-bold text-gray-900 tracking-tight dark:text-white`}>
                      Mejores Opciones Encontradas
                    </h2>
                    <span className={`font-bold px-4 py-2 rounded-full bg-gray-100 text-gray-800 shadow-md dark:bg-gray-800 dark:text-gray-300`}>
                      {bancosEncontrados.length} productos
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {bancosEncontrados.map((banco, index) => (
                      <TarjetaBanco 
                        key={`${banco.banco_nombre}-${banco.nombre_comercial}-${index}`}
                        banco={banco} 
                        index={index} 
                        onSelect={seleccionarTasa}
                        formatearMoneda={formatearMoneda}
                        
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Botón de cambio de tema (Minimalista Fintech) */}
      <button
        onClick={() => setTemaOscuro(!temaOscuro)}
        className="fixed bottom-8 right-8 w-12 h-12 rounded-full border border-gray-200 shadow-sm flex items-center justify-center transition-all duration-300 hover:shadow-md z-50 bg-white text-gray-900 hover:bg-gray-50 dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100 dark:hover:bg-gray-800 dark:hover:border-gray-700"
        aria-label="Cambiar tema"
      >
        {!temaOscuro ? (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
          </svg>
        ) : (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
          </svg>
        )}
      </button>
    </div>
  );
}

export default App;