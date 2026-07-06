import { useState, useEffect, useMemo, useCallback, memo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const API_URL = import.meta.env.VITE_API_URL || 'http://simulador-bancario.test';

// Componente memoizado para tarjetas de bancos
const TarjetaBanco = memo(({ banco, index, onSelect, formatearMoneda, temaOscuro }) => {
  const [isHovered, setIsHovered] = useState(false);
  
  return (
    <div 
      className={`relative rounded-3xl p-6 transition-all duration-500 cursor-pointer group ${
        temaOscuro 
          ? 'bg-white shadow-xl hover:shadow-2xl' 
          : 'bg-white/70 backdrop-blur-xl border border-white/50 shadow-lg hover:shadow-2xl'
      }`}
      style={{ 
        animationDelay: `${index * 100}ms`,
        transform: isHovered ? 'perspective(1000px) rotateX(2deg) rotateY(-2deg) translateY(-8px)' : 'perspective(1000px) rotateX(0) rotateY(0) translateY(0)',
        transition: 'transform 0.3s ease, box-shadow 0.3s ease'
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Borde con gradiente */}
      {!temaOscuro && (
        <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-emerald-400/20 via-blue-400/20 to-purple-400/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500 -z-10 blur-xl"></div>
      )}
      
      {index === 0 && (
        <div className="absolute top-4 left-4 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white text-xs font-bold px-3 py-1 rounded-full z-10 shadow-lg shadow-emerald-500/50">
          Mejor Tasa
        </div>
      )}
      
      <div className="flex flex-col gap-4 mt-8">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h3 className={`text-2xl font-bold ${temaOscuro ? 'text-gray-900' : 'bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent'}`}>
              {banco.banco_nombre}
            </h3>
            <p className={`text-sm mt-1 ${temaOscuro ? 'text-gray-500' : 'text-gray-600'}`}>
              {banco.nombre_comercial}
            </p>
          </div>
          <div className={`p-3 rounded-full flex-shrink-0 ${
            temaOscuro 
              ? 'bg-emerald-50' 
              : 'bg-gradient-to-br from-emerald-100 to-emerald-50 shadow-md shadow-emerald-200/50'
          }`}>
            <svg className="w-6 h-6 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
            </svg>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className={`text-xs font-semibold px-3 py-1 rounded-full capitalize ${
            temaOscuro 
              ? 'bg-gray-100 text-gray-700' 
              : 'bg-gradient-to-r from-emerald-100 to-blue-100 text-gray-700 shadow-sm'
          }`}>
            {banco.categoria_estandarizada}
          </span>
        </div>

        <div className={`rounded-2xl p-4 border ${
          temaOscuro 
            ? 'bg-gray-50 border-gray-100' 
            : 'bg-white/50 backdrop-blur-sm border-white/50 shadow-inner'
        }`}>
          <p className={`text-sm italic line-clamp-2 ${temaOscuro ? 'text-gray-600' : 'text-gray-700'}`}>
            "{banco.condiciones_especiales || 'Revisar condiciones en agencia.'}"
          </p>
          <div className={`flex gap-4 mt-3 text-xs font-medium ${temaOscuro ? 'text-gray-500' : 'text-gray-600'}`}>
            {banco.monto_maximo && <span>Monto Máx: <span className={`font-bold ${temaOscuro ? 'text-gray-900' : 'text-gray-800'}`}>{formatearMoneda(banco.monto_maximo)}</span></span>}
            {banco.plazo_maximo && <span>Plazo Máx: <span className={`font-bold ${temaOscuro ? 'text-gray-900' : 'text-gray-800'}`}>{banco.plazo_maximo} meses</span></span>}
          </div>
        </div>

        <div className="flex items-end justify-between pt-2">
          <div>
            <div className={`text-4xl font-bold ${temaOscuro ? 'text-gray-900' : 'bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent'}`}>
              {banco.tasa_interes_anual}%
            </div>
            <div className={`text-xs font-medium uppercase tracking-wide ${temaOscuro ? 'text-gray-500' : 'text-gray-600'}`}>
              Tasa Anual
            </div>
          </div>
          <button 
            onClick={() => onSelect(banco.tasa_interes_anual)}
            className={`font-bold py-3 px-6 rounded-xl transition-all shadow-lg hover:shadow-xl ${
              temaOscuro 
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white' 
                : 'bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white shadow-emerald-500/50'
            }`}
          >
            Simular →
          </button>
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
        ? temaOscuro ? 'bg-amber-50 hover:bg-amber-100' : 'bg-amber-50/50 hover:bg-amber-100/70'
        : temaOscuro ? 'hover:bg-gray-50' : 'hover:bg-emerald-50/30'
    }`}>
      <td className={`p-4 font-bold ${temaOscuro ? 'text-gray-900' : 'text-gray-800'}`}>{fila.periodo}</td>
      <td className="p-4">
        <span className={`px-3 py-1 rounded-full text-xs font-bold ${
          esGracia 
            ? 'bg-amber-100 text-amber-900' 
            : (tablaActiva === 'frances' ? 'bg-blue-100 text-blue-900' : 'bg-emerald-100 text-emerald-900')
        }`}>
          {fila.tipo}
        </span>
      </td>
      <td className={`p-4 font-bold ${temaOscuro ? 'text-gray-900' : 'text-gray-800'}`}>${fila.cuota}</td>
      <td className="p-4 text-rose-600 font-medium">${fila.interes}</td>
      <td className="p-4 text-emerald-700 font-medium">${fila.amortizacion}</td>
      <td className={`p-4 font-semibold ${temaOscuro ? 'text-gray-900' : 'text-gray-800'}`}>${fila.saldo}</td>
    </tr>
  );
});

function App() {
  const [temaOscuro, setTemaOscuro] = useState(true);
  const [vistaActiva, setVistaActiva] = useState('manual');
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

  const validarCapital = useCallback((valor) => {
    const num = parseFloat(valor);
    if (!valor) return null;
    if (num < 100) return 'Monto mínimo: $100';
    if (num > 10000000) return 'Monto máximo: $10,000,000';
    return null;
  }, []);

  const validarPeriodos = useCallback((valor) => {
    const num = parseInt(valor);
    if (!valor) return null;
    if (num < 1) return 'Mínimo 1 periodo';
    if (num > 360) return 'Máximo 360 periodos (30 años)';
    return null;
  }, []);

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

  const seleccionarTasa = useCallback((tasaSeleccionada) => {
    setTasa(tasaSeleccionada);
    if (busquedaMonto) setCapital(busquedaMonto);
    if (busquedaPlazo) setPeriodos(busquedaPlazo);
    setFrecuencia('mensual'); 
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
    <div className={`min-h-screen font-sans relative overflow-hidden transition-colors duration-500 ${
      temaOscuro ? 'bg-[#061a0f] text-white' : 'bg-gradient-to-br from-emerald-50 via-blue-50 to-purple-50 text-gray-900'
    }`} style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
      
      {/* Fondo modo oscuro */}
      {temaOscuro && (
        <>
          <div className="absolute inset-0 bg-gradient-to-br from-[#061a0f] via-[#0a2818] to-[#061a0f]"></div>
          <div className="absolute inset-0" style={{
            backgroundImage: `radial-gradient(circle at 50% 50%, rgba(16, 185, 129, 0.15) 0%, transparent 50%)`,
          }}></div>
          <div className="absolute inset-0 opacity-10" style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)`,
            backgroundSize: '50px 50px'
          }}></div>
        </>
      )}

      {/* Fondo modo claro con patrón animado */}
      {!temaOscuro && (
        <>
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-50 via-blue-50 to-purple-50"></div>
          <div className="absolute inset-0 opacity-30" style={{
            backgroundImage: `radial-gradient(circle at 20% 50%, rgba(16, 185, 129, 0.1) 0%, transparent 50%), radial-gradient(circle at 80% 80%, rgba(59, 130, 246, 0.1) 0%, transparent 50%), radial-gradient(circle at 40% 20%, rgba(168, 85, 247, 0.1) 0%, transparent 50%)`,
          }}></div>
          {/* Patrón decorativo sutil */}
          <div className="absolute inset-0 opacity-5" style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%2310b981' fill-opacity='0.4'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          }}></div>
        </>
      )}
      
      {/* Contenido principal */}
      <div className="relative z-10">
        {/* NavBar */}
        <nav className={`border-b backdrop-blur-xl transition-colors duration-500 ${
          temaOscuro ? 'bg-black/20 border-white/10' : 'bg-white/70 border-white/50 shadow-lg'
        }`}>
          <div className="max-w-7xl mx-auto px-8 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white text-lg shadow-lg ${
                temaOscuro 
                  ? 'bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-emerald-500/50' 
                  : 'bg-gradient-to-br from-emerald-500 to-blue-500 shadow-emerald-500/30'
              }`}>
                S
              </div>
              <span className={`text-xl font-bold tracking-tight ${temaOscuro ? 'text-white' : 'bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent'}`}>
                Simulador Pro
              </span>
            </div>
            
            <div className="flex items-center gap-6">
              <button 
                onClick={() => setVistaActiva('manual')}
                className={`px-5 py-2 rounded-xl font-semibold transition-all ${
                  vistaActiva === 'manual' 
                    ? temaOscuro 
                      ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/50' 
                      : 'bg-gradient-to-r from-emerald-500 to-blue-500 text-white shadow-lg shadow-emerald-500/30'
                    : temaOscuro 
                      ? 'text-gray-300 hover:text-white hover:bg-white/10' 
                      : 'text-gray-600 hover:text-gray-900 hover:bg-white/50'
                }`}
              >
                🛠️ Simulador Manual
              </button>
              <button 
                onClick={() => setVistaActiva('buscador')}
                className={`px-5 py-2 rounded-xl font-semibold transition-all ${
                  vistaActiva === 'buscador' 
                    ? temaOscuro 
                      ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/50' 
                      : 'bg-gradient-to-r from-emerald-500 to-blue-500 text-white shadow-lg shadow-emerald-500/30'
                    : temaOscuro 
                      ? 'text-gray-300 hover:text-white hover:bg-white/10' 
                      : 'text-gray-600 hover:text-gray-900 hover:bg-white/50'
                }`}
              >
                🔍 Matchmaker IA
              </button>
            </div>

            <button className={`px-6 py-2 rounded-xl font-semibold transition-all ${
              temaOscuro 
                ? 'border-2 border-emerald-500 text-emerald-400 hover:bg-emerald-500 hover:text-white' 
                : 'border-2 border-emerald-500 text-emerald-600 hover:bg-emerald-500 hover:text-white shadow-md hover:shadow-lg'
            }`}>
              Get Started
            </button>
          </div>
        </nav>

        {/* Hero Section */}
        <div className="max-w-7xl mx-auto px-8 py-16">
          <div className="text-center mb-12">
            <div className={`inline-flex items-center gap-2 backdrop-blur-sm border rounded-full px-4 py-2 mb-6 ${
              temaOscuro 
                ? 'bg-white/10 border-white/20' 
                : 'bg-white/70 border-white/50 shadow-md'
            }`}>
              <span className="bg-gradient-to-r from-emerald-500 to-blue-500 text-white text-xs font-bold px-2 py-0.5 rounded shadow-md">NEW</span>
              <span className={`text-sm ${temaOscuro ? 'text-gray-300' : 'text-gray-700'}`}>AI-Powered Financial Analysis</span>
            </div>
            
            <h1 className={`text-6xl font-bold mb-4 leading-tight ${
              temaOscuro 
                ? 'text-white' 
                : 'bg-gradient-to-r from-emerald-600 via-blue-600 to-purple-600 bg-clip-text text-transparent'
            }`}>
              {vistaActiva === 'manual' ? 'Simula tu Crédito' : 'Encuentra la Mejor Tasa'}
            </h1>
            <p className={`text-xl max-w-2xl mx-auto ${temaOscuro ? 'text-gray-400' : 'text-gray-600'}`}>
              {vistaActiva === 'manual' 
                ? 'Calcula cuotas, intereses y compara sistemas de amortización con precisión profesional.'
                : 'Nuestro IA analiza los tarifarios bancarios para encontrar las mejores opciones para ti.'}
            </p>
          </div>

          {/* Error global */}
          {errorBusqueda && (
            <div className={`max-w-4xl mx-auto mb-8 backdrop-blur-sm border rounded-2xl p-6 ${
              temaOscuro 
                ? 'bg-red-500/20 border-red-500/50 text-red-200' 
                : 'bg-red-50/80 border-red-200 text-red-800 shadow-lg'
            }`}>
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
              {/* Formulario */}
              <div className={`max-w-5xl mx-auto rounded-3xl shadow-2xl p-8 transition-all duration-500 ${
                temaOscuro 
                  ? 'bg-white' 
                  : 'bg-white/70 backdrop-blur-xl border border-white/50 shadow-xl shadow-emerald-200/20'
              }`}>
                <form onSubmit={calcularAmortizacion} className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <label className={`text-sm font-semibold mb-2 block ${temaOscuro ? 'text-gray-700' : 'text-gray-700'}`}>Capital ($)</label>
                    <input 
                      type="text" 
                      value={formatearMoneda(capital)}
                      onChange={(e) => {
                        const soloNumeros = e.target.value.replace(/[^0-9]/g, '');
                        setCapital(soloNumeros);
                        setErrorCapital(validarCapital(soloNumeros));
                      }}
                      required 
                      className={`w-full p-4 border-2 rounded-xl outline-none font-bold text-lg transition-all ${
                        temaOscuro 
                          ? 'bg-gray-50 border-gray-200 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-gray-900' 
                          : 'bg-white/50 backdrop-blur-sm border-white/50 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-gray-900 shadow-inner'
                      }`} 
                    />
                    {errorCapital && <p className="text-red-500 text-xs mt-1 font-medium">{errorCapital}</p>}
                  </div>
                  
                  <div>
                    <label className={`text-sm font-semibold mb-2 block ${temaOscuro ? 'text-gray-700' : 'text-gray-700'}`}>Frecuencia</label>
                    <select 
                      value={frecuencia} 
                      onChange={(e) => setFrecuencia(e.target.value)} 
                      className={`w-full p-4 border-2 rounded-xl outline-none font-bold text-lg cursor-pointer transition-all ${
                        temaOscuro 
                          ? 'bg-gray-50 border-gray-200 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-gray-900' 
                          : 'bg-white/50 backdrop-blur-sm border-white/50 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-gray-900 shadow-inner'
                      }`}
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
                    <label className={`text-sm font-semibold mb-2 block ${temaOscuro ? 'text-gray-700' : 'text-gray-700'}`}>Tasa Anual (%)</label>
                    <input 
                      type="number" 
                      step="any" 
                      value={tasa} 
                      onChange={(e) => {
                        setTasa(e.target.value);
                        setErrorTasa(validarTasa(e.target.value));
                      }}
                      required 
                      className={`w-full p-4 border-2 rounded-xl outline-none font-bold text-lg transition-all ${
                        temaOscuro 
                          ? 'bg-gray-50 border-gray-200 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-gray-900' 
                          : 'bg-white/50 backdrop-blur-sm border-white/50 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-gray-900 shadow-inner'
                      }`} 
                    />
                    {errorTasa && <p className="text-red-500 text-xs mt-1 font-medium">{errorTasa}</p>}
                  </div>
                  
                  <div>
                    <label className={`text-sm font-semibold mb-2 block ${temaOscuro ? 'text-gray-700' : 'text-gray-700'}`}>Plazo ({nombresPeriodos[frecuencia]})</label>
                    <input 
                      type="number" 
                      value={periodos} 
                      onChange={(e) => {
                        setPeriodos(e.target.value);
                        setErrorPeriodos(validarPeriodos(e.target.value));
                      }}
                      required 
                      className={`w-full p-4 border-2 rounded-xl outline-none font-bold text-lg transition-all ${
                        temaOscuro 
                          ? 'bg-gray-50 border-gray-200 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-gray-900' 
                          : 'bg-white/50 backdrop-blur-sm border-white/50 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-gray-900 shadow-inner'
                      }`} 
                    />
                    {errorPeriodos && <p className="text-red-500 text-xs mt-1 font-medium">{errorPeriodos}</p>}
                  </div>
                  
                  <div>
                    <label className="text-sm font-semibold text-amber-600 mb-2 block">Gracia ({nombresPeriodos[frecuencia]})</label>
                    <input 
                      type="number" 
                      value={gracia} 
                      onChange={(e) => {
                        setGracia(e.target.value);
                        setErrorGracia(validarGracia(e.target.value));
                      }}
                      min="0" 
                      className={`w-full p-4 border-2 rounded-xl outline-none font-bold text-lg transition-all ${
                        temaOscuro 
                          ? 'bg-amber-50 border-amber-200 focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-amber-700' 
                          : 'bg-amber-50/70 backdrop-blur-sm border-amber-200 focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-amber-700 shadow-inner'
                      }`} 
                    />
                    {errorGracia && <p className="text-red-500 text-xs mt-1 font-medium">{errorGracia}</p>}
                  </div>
                  
                  <button 
                    type="submit" 
                    disabled={cargando} 
                    className={`w-full font-bold py-4 px-6 rounded-xl transition-all transform hover:-translate-y-0.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      temaOscuro 
                        ? 'bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-700 hover:to-emerald-600 text-white shadow-lg shadow-emerald-500/50' 
                        : 'bg-gradient-to-r from-emerald-500 to-blue-500 hover:from-emerald-600 hover:to-blue-600 text-white shadow-lg shadow-emerald-500/30'
                    }`}
                  >
                    {cargando ? 'Calculando...' : 'Calcular Simulación'}
                  </button>
                </form>
              </div>

              {/* Resultados */}
              {resultado && (
                <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div className={`rounded-3xl p-8 shadow-2xl transition-all duration-500 ${
                    temaOscuro 
                      ? 'bg-white' 
                      : 'bg-white/70 backdrop-blur-xl border border-white/50 shadow-xl shadow-blue-200/20'
                  }`}>
                    <div className="flex items-start justify-between mb-6">
                      <div>
                        <h3 className={`text-lg font-semibold mb-1 ${temaOscuro ? 'text-gray-600' : 'text-gray-700'}`}>Sistema Francés</h3>
                        <p className="text-xs text-gray-400 uppercase tracking-wide">Cuota Fija</p>
                      </div>
                      <div className={`p-3 rounded-full ${
                        temaOscuro 
                          ? 'bg-blue-50' 
                          : 'bg-gradient-to-br from-blue-100 to-blue-50 shadow-md shadow-blue-200/50'
                      }`}>
                        <svg className="w-6 h-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                        </svg>
                      </div>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <p className={`text-sm mb-1 ${temaOscuro ? 'text-gray-500' : 'text-gray-600'}`}>Pago por periodo</p>
                        <p className={`text-3xl font-bold ${temaOscuro ? 'text-gray-900' : 'bg-gradient-to-r from-blue-600 to-blue-500 bg-clip-text text-transparent'}`}>
                          ${resultado.frances.cuota_regular}
                        </p>
                      </div>
                      <div className={`pt-4 border-t ${temaOscuro ? 'border-gray-100' : 'border-gray-200/50'}`}>
                        <p className={`text-sm mb-1 ${temaOscuro ? 'text-gray-500' : 'text-gray-600'}`}>Total a pagar</p>
                        <p className={`text-4xl font-bold ${temaOscuro ? 'text-blue-600' : 'bg-gradient-to-r from-blue-600 to-blue-500 bg-clip-text text-transparent'}`}>
                          ${resultado.frances.total_pagar}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className={`rounded-3xl p-8 shadow-2xl transition-all duration-500 ${
                    temaOscuro 
                      ? 'bg-white' 
                      : 'bg-white/70 backdrop-blur-xl border border-white/50 shadow-xl shadow-emerald-200/20'
                  }`}>
                    <div className="flex items-start justify-between mb-6">
                      <div>
                        <h3 className={`text-lg font-semibold mb-1 ${temaOscuro ? 'text-gray-600' : 'text-gray-700'}`}>Sistema Alemán</h3>
                        <p className="text-xs text-gray-400 uppercase tracking-wide">Cuota Variable</p>
                      </div>
                      <div className={`p-3 rounded-full ${
                        temaOscuro 
                          ? 'bg-emerald-50' 
                          : 'bg-gradient-to-br from-emerald-100 to-emerald-50 shadow-md shadow-emerald-200/50'
                      }`}>
                        <svg className="w-6 h-6 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                        </svg>
                      </div>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <p className={`text-sm mb-1 ${temaOscuro ? 'text-gray-500' : 'text-gray-600'}`}>Rango de Cuotas</p>
                        <p className={`text-2xl font-bold ${temaOscuro ? 'text-gray-900' : 'bg-gradient-to-r from-emerald-600 to-emerald-500 bg-clip-text text-transparent'}`}>
                          ${resultado.aleman.primera_cuota} → ${resultado.aleman.ultima_cuota}
                        </p>
                      </div>
                      <div className={`pt-4 border-t ${temaOscuro ? 'border-gray-100' : 'border-gray-200/50'}`}>
                        <p className={`text-sm mb-1 ${temaOscuro ? 'text-gray-500' : 'text-gray-600'}`}>Total a pagar</p>
                        <p className={`text-4xl font-bold ${temaOscuro ? 'text-emerald-600' : 'bg-gradient-to-r from-emerald-600 to-emerald-500 bg-clip-text text-transparent'}`}>
                          ${resultado.aleman.total_pagar}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-3xl p-8 shadow-2xl text-white">
                    <div className="flex items-start justify-between mb-6">
                      <div>
                        <h3 className="text-lg font-semibold text-emerald-100 mb-1">Ahorro Total</h3>
                        <p className="text-xs text-emerald-200 uppercase tracking-wide">Sistema Alemán vs Francés</p>
                      </div>
                      <div className="bg-white/20 p-3 rounded-full">
                        <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <p className="text-sm text-emerald-100 mb-1">Diferencia</p>
                        <p className="text-5xl font-bold">${Math.round((resultado.frances.total_pagar - resultado.aleman.total_pagar) * 100) / 100}</p>
                      </div>
                      <div className="pt-4 border-t border-white/20">
                        <p className="text-sm text-emerald-100">El sistema alemán te ahorra dinero en intereses totales</p>
                      </div>
                    </div>
                  </div>

                  <div className={`lg:col-span-2 rounded-3xl p-8 shadow-2xl transition-all duration-500 ${
                    temaOscuro 
                      ? 'bg-white' 
                      : 'bg-white/70 backdrop-blur-xl border border-white/50 shadow-xl shadow-purple-200/20'
                  }`}>
                    <div className="flex items-center justify-between mb-6">
                      <div>
                        <h3 className={`text-lg font-semibold mb-1 ${temaOscuro ? 'text-gray-900' : 'bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent'}`}>
                          Tendencia de Pagos
                        </h3>
                        <p className={`text-sm ${temaOscuro ? 'text-gray-500' : 'text-gray-600'}`}>Comparación de cuotas entre sistemas</p>
                      </div>
                      <div className="flex items-center gap-4 text-sm">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                          <span className={`font-medium ${temaOscuro ? 'text-gray-600' : 'text-gray-700'}`}>Francés</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 bg-emerald-500 rounded-full"></div>
                          <span className={`font-medium ${temaOscuro ? 'text-gray-600' : 'text-gray-700'}`}>Alemán</span>
                        </div>
                      </div>
                    </div>
                    <div className="h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={datosGrafica} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke={temaOscuro ? '#e5e7eb' : '#d1d5db'} vertical={false} />
                          <XAxis dataKey="periodo" stroke={temaOscuro ? '#9ca3af' : '#6b7280'} fontSize={12} tickLine={false} axisLine={false} />
                          <YAxis stroke={temaOscuro ? '#9ca3af' : '#6b7280'} fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v}`} />
                          <Tooltip 
                            contentStyle={{ 
                              backgroundColor: temaOscuro ? '#fff' : 'rgba(255,255,255,0.9)', 
                              borderColor: '#e5e7eb', 
                              borderRadius: '12px', 
                              boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
                              backdropFilter: 'blur(10px)'
                            }} 
                            itemStyle={{ color: '#111827', fontWeight: 'bold' }} 
                            formatter={(value) => [`$${value}`, undefined]} 
                          />
                          <Line type="monotone" dataKey="frances" name="Francés" stroke="#3b82f6" strokeWidth={3} dot={false} activeDot={{ r: 6, fill: '#3b82f6' }} />
                          <Line type="monotone" dataKey="aleman" name="Alemán" stroke="#10b981" strokeWidth={3} dot={false} activeDot={{ r: 6, fill: '#10b981' }} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className={`rounded-3xl p-8 shadow-2xl flex flex-col items-center justify-center transition-all duration-500 ${
                    temaOscuro 
                      ? 'bg-white' 
                      : 'bg-white/70 backdrop-blur-xl border border-white/50 shadow-xl shadow-emerald-200/20'
                  }`}>
                    <div className={`p-4 rounded-full mb-4 ${
                      temaOscuro 
                        ? 'bg-emerald-50' 
                        : 'bg-gradient-to-br from-emerald-100 to-emerald-50 shadow-md shadow-emerald-200/50'
                    }`}>
                      <svg className="w-8 h-8 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                      </svg>
                    </div>
                    <h3 className={`text-lg font-semibold mb-2 ${temaOscuro ? 'text-gray-900' : 'bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent'}`}>
                      Exportar Reporte
                    </h3>
                    <p className={`text-sm text-center mb-4 ${temaOscuro ? 'text-gray-500' : 'text-gray-600'}`}>
                      Descarga tu simulación en formato CSV
                    </p>
                    <button 
                      onClick={exportarExcel}
                      className={`w-full font-bold py-3 px-6 rounded-xl transition-all shadow-lg ${
                        temaOscuro 
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white' 
                          : 'bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white shadow-emerald-500/30'
                      }`}
                    >
                      📊 Descargar CSV
                    </button>
                  </div>

                  <div className={`lg:col-span-3 rounded-3xl shadow-2xl overflow-hidden transition-all duration-500 ${
                    temaOscuro 
                      ? 'bg-white' 
                      : 'bg-white/70 backdrop-blur-xl border border-white/50 shadow-xl'
                  }`}>
                    <div className={`flex items-center p-4 ${temaOscuro ? 'bg-gray-50' : 'bg-white/50 backdrop-blur-sm'}`}>
                      <button 
                        onClick={() => setTablaActiva('frances')} 
                        className={`flex-1 py-3 text-sm font-bold uppercase tracking-wider transition-colors rounded-xl ${
                          tablaActiva === 'frances' 
                            ? temaOscuro 
                              ? 'bg-white text-blue-600 shadow-md' 
                              : 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-md shadow-blue-500/30'
                            : temaOscuro 
                              ? 'text-gray-500 hover:bg-gray-100' 
                              : 'text-gray-600 hover:bg-white/50'
                        }`}
                      >
                        Tabla Francesa
                      </button>
                      <button 
                        onClick={() => setTablaActiva('aleman')} 
                        className={`flex-1 py-3 text-sm font-bold uppercase tracking-wider transition-colors rounded-xl ${
                          tablaActiva === 'aleman' 
                            ? temaOscuro 
                              ? 'bg-white text-emerald-600 shadow-md' 
                              : 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-white shadow-md shadow-emerald-500/30'
                            : temaOscuro 
                              ? 'text-gray-500 hover:bg-gray-100' 
                              : 'text-gray-600 hover:bg-white/50'
                        }`}
                      >
                        Tabla Alemana
                      </button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead>
                          <tr className={`border-b ${temaOscuro ? 'bg-gray-50 border-gray-200' : 'bg-white/50 border-gray-200/50'} text-gray-500 text-xs font-bold uppercase tracking-wider`}>
                            <th className="p-4">Periodo</th>
                            <th className="p-4">Estado</th>
                            <th className="p-4">Cuota Total</th>
                            <th className="p-4">Interés</th>
                            <th className="p-4">Abono Capital</th>
                            <th className="p-4">Saldo Restante</th>
                          </tr>
                        </thead>
                        <tbody className={`text-sm divide-y ${temaOscuro ? 'divide-gray-100' : 'divide-gray-200/50'}`}>
                          {filasVisiblesTabla.map((fila) => (
                            <FilaTabla key={fila.periodo} fila={fila} tablaActiva={tablaActiva} temaOscuro={temaOscuro} />
                          ))}
                        </tbody>
                      </table>
                      {resultado && resultado[tablaActiva].tabla.length > filasVisibles && (
                        <div className={`p-4 text-center ${temaOscuro ? 'bg-gray-50 border-t border-gray-200' : 'bg-white/50 border-t border-gray-200/50'}`}>
                          <button 
                            onClick={cargarMasFilas}
                            className={`font-bold py-2 px-6 rounded-xl transition-colors cursor-pointer ${
                              temaOscuro 
                                ? 'bg-blue-600 hover:bg-blue-700 text-white' 
                                : 'bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white shadow-md shadow-blue-500/30'
                            }`}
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
              <div className={`max-w-5xl mx-auto rounded-3xl shadow-2xl p-8 transition-all duration-500 ${
                temaOscuro 
                  ? 'bg-white' 
                  : 'bg-white/70 backdrop-blur-xl border border-white/50 shadow-xl shadow-emerald-200/20'
              }`}>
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
                      className={`w-full p-4 border-2 rounded-xl outline-none font-bold text-lg transition-all ${
                        temaOscuro 
                          ? 'bg-gray-50 border-gray-200 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-gray-900' 
                          : 'bg-white/50 backdrop-blur-sm border-white/50 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-gray-900 shadow-inner'
                      }`} 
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
                      className={`w-full p-4 border-2 rounded-xl outline-none font-bold text-lg transition-all ${
                        temaOscuro 
                          ? 'bg-gray-50 border-gray-200 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-gray-900' 
                          : 'bg-white/50 backdrop-blur-sm border-white/50 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-gray-900 shadow-inner'
                      }`} 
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
                      className={`w-full p-4 border-2 rounded-xl outline-none font-bold text-lg cursor-pointer transition-all ${
                        temaOscuro 
                          ? 'bg-gray-50 border-gray-200 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-gray-900' 
                          : 'bg-white/50 backdrop-blur-sm border-white/50 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-gray-900 shadow-inner'
                      }`}
                    >
                      <option value="">Todas</option>
                      <option value="consumo">Consumo</option>
                      <option value="microcredito">Microcrédito</option>
                      <option value="pyme">PYME</option>
                      <option value="hipotecario">Hipotecario</option>
                      <option value="educativo">Educativo</option>
                      <option value="inversion">Inversión</option>
                    </select>
                  </div>
                  
                  <div className="flex items-end">
                    <button 
                      type="button" 
                      onClick={buscarBancosApi} 
                      disabled={buscandoBancos} 
                      className={`w-full font-bold py-4 px-6 rounded-xl transition-all transform hover:-translate-y-0.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                        temaOscuro 
                          ? 'bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-700 hover:to-emerald-600 text-white shadow-lg shadow-emerald-500/50' 
                          : 'bg-gradient-to-r from-emerald-500 to-blue-500 hover:from-emerald-600 hover:to-blue-600 text-white shadow-lg shadow-emerald-500/30'
                      }`}
                    >
                      {buscandoBancos ? 'Buscando...' : '🔍 Buscar'}
                    </button>
                  </div>
                </div>
              </div>

              {buscandoBancos && (
                <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className={`rounded-3xl p-6 shadow-xl animate-pulse transition-all duration-500 ${
                      temaOscuro 
                        ? 'bg-white' 
                        : 'bg-white/70 backdrop-blur-xl border border-white/50'
                    }`}>
                      <div className="flex items-start justify-between mb-4">
                        <div className="space-y-2">
                          <div className={`h-6 w-32 rounded ${temaOscuro ? 'bg-gray-200' : 'bg-gray-300/50'}`}></div>
                          <div className={`h-4 w-48 rounded ${temaOscuro ? 'bg-gray-200' : 'bg-gray-300/50'}`}></div>
                        </div>
                        <div className={`h-12 w-12 rounded-full ${temaOscuro ? 'bg-gray-200' : 'bg-gray-300/50'}`}></div>
                      </div>
                      <div className={`h-4 w-20 rounded-full mb-4 ${temaOscuro ? 'bg-gray-200' : 'bg-gray-300/50'}`}></div>
                      <div className={`h-24 rounded-2xl mb-4 ${temaOscuro ? 'bg-gray-100' : 'bg-gray-200/50'}`}></div>
                      <div className="flex items-end justify-between">
                        <div className={`h-10 w-24 rounded ${temaOscuro ? 'bg-gray-200' : 'bg-gray-300/50'}`}></div>
                        <div className={`h-12 w-32 rounded-xl ${temaOscuro ? 'bg-gray-200' : 'bg-gray-300/50'}`}></div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {!buscandoBancos && bancosEncontrados.length === 0 && !errorBusqueda && (
                <div className={`max-w-2xl mx-auto rounded-3xl p-12 shadow-2xl text-center transition-all duration-500 ${
                  temaOscuro 
                    ? 'bg-white' 
                    : 'bg-white/70 backdrop-blur-xl border border-white/50 shadow-xl'
                }`}>
                  <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 ${
                    temaOscuro ? 'bg-gray-100' : 'bg-gradient-to-br from-gray-100 to-gray-50 shadow-md'
                  }`}>
                    <svg className="w-10 h-10 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <h3 className={`text-2xl font-bold mb-2 ${temaOscuro ? 'text-gray-900' : 'bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent'}`}>
                    No hay resultados
                  </h3>
                  <p className={temaOscuro ? 'text-gray-500' : 'text-gray-600'}>
                    Ajusta los filtros de búsqueda para encontrar productos financieros.
                  </p>
                </div>
              )}

              {!buscandoBancos && bancosEncontrados.length > 0 && (
                <div className="max-w-7xl mx-auto">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className={`text-2xl font-bold ${temaOscuro ? 'text-white' : 'bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent'}`}>
                      Mejores Opciones Encontradas
                    </h2>
                    <span className={`font-bold px-4 py-2 rounded-full ${
                      temaOscuro 
                        ? 'bg-emerald-500/20 text-emerald-400' 
                        : 'bg-gradient-to-r from-emerald-100 to-blue-100 text-gray-800 shadow-md'
                    }`}>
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
                        temaOscuro={temaOscuro}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Botón de cambio de tema */}
      <button
        onClick={() => setTemaOscuro(!temaOscuro)}
        className={`fixed bottom-8 right-8 w-14 h-14 rounded-full shadow-2xl flex items-center justify-center transition-all duration-300 hover:scale-110 z-50 ${
          temaOscuro 
            ? 'bg-white text-gray-900 hover:bg-gray-100 shadow-emerald-500/50' 
            : 'bg-gradient-to-br from-emerald-500 to-blue-500 text-white hover:from-emerald-600 hover:to-blue-600 shadow-emerald-500/30'
        }`}
        aria-label="Cambiar tema"
      >
        {temaOscuro ? (
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
          </svg>
        ) : (
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
          </svg>
        )}
      </button>
    </div>
  );
}

export default App;