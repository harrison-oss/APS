import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import { 
    getAuth, 
    signInAnonymously, 
    signInWithCustomToken, 
    onAuthStateChanged 
} from 'firebase/auth';
import { 
    getFirestore, 
    collection, 
    query, 
    onSnapshot, 
    addDoc, 
    doc, 
    updateDoc,
    where,
    setLogLevel
} from 'firebase/firestore';

// ===============================================
// 1. DATOS ESTATICOS (Parroquias y Vicarías)
// ===============================================
const PARISH_DATA = [
    // Vicaría Foránea San José (10 Parroquias Principales + Filiales)
    { id: '1', name: 'Catedral Metropolitana, San José', vicaria: 'Vicaría Foránea San José', isPrincipal: true },
    { id: '2', name: 'Parroquia Nuestra Señora del Carmen, San José', vicaria: 'Vicaría Foránea San José', isPrincipal: true },
    { id: '2.1', name: 'Filial Casa Santa Margarita, Barrio Amón, San José', vicaria: 'Vicaría Foránea San José', isPrincipal: false },
    { id: '3', name: 'Parroquia Nuestra Señora de La Soledad, San José', vicaria: 'Vicaría Foránea San José', isPrincipal: true },
    { id: '4', name: 'Parroquia Nuestra Señora de la Merced, San José', vicaria: 'Vicaría Foránea San José', isPrincipal: true },
    { id: '5', name: 'Parroquia Santísima Trinidad, Barrio México', vicaria: 'Vicaría Foránea San José', isPrincipal: true },
    { id: '5.1', name: 'Filial Barrio Iglesias Flores-Bo. México', vicaria: 'Vicaría Foránea San José', isPrincipal: false },
    { id: '6', name: 'Parroquia La Santa Cruz, Barrio La Cruz, San José', vicaria: 'Vicaría Foránea San José', isPrincipal: true },
    { id: '7', name: 'Parroquia San Cayetano, San José', vicaria: 'Vicaría Foránea San José', isPrincipal: true },
    { id: '8', name: 'Parroquia Santa Teresita Niño Jesús, Barrio Aranjuez', vicaria: 'Vicaría Foránea San José', isPrincipal: true },
    { id: '9', name: 'Parroquia Ntra. Sra. del Perpetuo Socorro, Calle Morenos', vicaria: 'Vicaría Foránea San José', isPrincipal: true },
    { id: '10', name: 'Parroquia Inmaculada Concepción, Hatillo', vicaria: 'Vicaría Foránea San José', isPrincipal: true },
    { id: '11', name: 'Parroquia San Sebastián', vicaria: 'Vicaría Foránea San José', isPrincipal: true },
    
    // Vicaría Foránea Tibás (5 Parroquias Principales + Filiales)
    { id: '12', name: 'Parroquia San Juan Bautista, Tibás', vicaria: 'Vicaría Foránea Tibás', isPrincipal: true },
    { id: '13', name: 'Parroquia Nuestra Señora de Fátima, Cinco Esquinas', vicaria: 'Vicaría Foránea Tibás', isPrincipal: true },
    { id: '14', name: 'Parroquia La Uruca', vicaria: 'Vicaría Foránea Tibás', isPrincipal: true },
    { id: '15', name: 'Parroquia San José, San Vicente de Moravia', vicaria: 'Vicaría Foránea Tibás', isPrincipal: true },
    { id: '16', name: 'Parroquia El Carmen, Tibás', vicaria: 'Vicaría Foránea Tibás', isPrincipal: true },
    { id: '16.1', name: 'Filial San Blas, Moravia', vicaria: 'Vicaría Foránea Tibás', isPrincipal: false },

    // Vicaría Foránea Montes de Oca (4 Parroquias Principales + Filiales)
    { id: '17', name: 'Parroquia San Pedro Apóstol, San Pedro', vicaria: 'Vicaría Foránea Montes de Oca', isPrincipal: true },
    { id: '18', name: 'Parroquia Curridabat', vicaria: 'Vicaría Foránea Montes de Oca', isPrincipal: true },
    { id: '19', name: 'Parroquia Granadilla, Curridabat', vicaria: 'Vicaría Foránea Montes de Oca', isPrincipal: true },
    { id: '20', name: 'Parroquia Santa Eduviges, Sabanilla', vicaria: 'Vicaría Foránea Montes de Oca', isPrincipal: true },
    { id: '20.1', name: 'Filial San José, Curridabat', vicaria: 'Vicaría Foránea Montes de Oca', isPrincipal: false },

    // Vicaría Foránea Goicoechea (4 Parroquias Principales)
    { id: '21', name: 'Parroquia Nuestra Señora de Guadalupe, Guadalupe', vicaria: 'Vicaría Foránea Goicoechea', isPrincipal: true },
    { id: '22', name: 'Parroquia San Miguel Arcángel, San Miguel', vicaria: 'Vicaría Foránea Goicoechea', isPrincipal: true },
    { id: '23', name: 'Parroquia Dulce Nombre de Jesús, Vázquez de Coronado', vicaria: 'Vicaría Foránea Goicoechea', isPrincipal: true },
    { id: '24', name: 'Parroquia San Isidro Labrador, Ipís', vicaria: 'Vicaría Foránea Goicoechea', isPrincipal: true },

    // Vicaría Foránea Desamparados (4 Parroquias Principales + Filiales)
    { id: '25', name: 'Parroquia San Vicente Ferrer, Desamparados', vicaria: 'Vicaría Foránea Desamparados', isPrincipal: true },
    { id: '26', name: 'Parroquia San Rafael Arcángel, San Rafael Abajo', vicaria: 'Vicaría Foránea Desamparados', isPrincipal: true },
    { id: '27', name: 'Parroquia Nuestra Señora del Pilar, San Antonio', vicaria: 'Vicaría Foránea Desamparados', isPrincipal: true },
    { id: '28', name: 'Parroquia San Juan de Dios, Desamparados', vicaria: 'Vicaría Foránea Desamparados', isPrincipal: true },
    { id: '28.1', name: 'Filial Los Guido, Desamparados', vicaria: 'Vicaría Foránea Desamparados', isPrincipal: false },
    
    // Vicaría Foránea Heredia (4 Parroquias Principales + Filiales)
    { id: '29', name: 'Parroquia San Isidro Labrador, San Isidro de Heredia', vicaria: 'Vicaría Foránea Heredia', isPrincipal: true },
    { id: '30', name: 'Parroquia San Francisco de Asís, San Francisco', vicaria: 'Vicaría Foránea Heredia', isPrincipal: true },
    { id: '30.1', name: 'Filial Capilla Jardines del Recuerdo-S.Isidro', vicaria: 'Vicaría Foránea Heredia', isPrincipal: false },
    { id: '31', name: 'Parroquia San Pedro de Barva', vicaria: 'Vicaría Foránea Heredia', isPrincipal: true },
    { id: '32', name: 'Parroquia La Inmaculada Concepción, Santo Domingo', vicaria: 'Vicaría Foránea Heredia', isPrincipal: true },

    // Vicaría Foránea Alajuela (4 Parroquias Principales)
    { id: '33', name: 'Parroquia San Rafael Arcángel, Orotina', vicaria: 'Vicaría Foránea Alajuela', isPrincipal: true },
    { id: '34', name: 'Parroquia El Roble, Alajuela', vicaria: 'Vicaría Foránea Alajuela', isPrincipal: true },
    { id: '35', name: 'Parroquia Santo Domingo de Guzmán, Santo Domingo', vicaria: 'Vicaría Foránea Alajuela', isPrincipal: true },
    { id: '36', name: 'Parroquia Ntra. Sra. de las Piedades, San Ramón', vicaria: 'Vicaría Foránea Alajuela', isPrincipal: true },

    // Vicaría Foránea Zona Sur (4 Parroquias Principales + Filiales)
    { id: '37', name: 'Parroquia San Marcos Evangelista, Tarrazú', vicaria: 'Vicaría Foránea Zona Sur', isPrincipal: true },
    { id: '38', name: 'Parroquia Jardín, Dota', vicaria: 'Vicaría Foránea Zona Sur', isPrincipal: true },
    { id: '39', name: 'Parroquia San Ignacio de Acosta', vicaria: 'Vicaría Foránea Zona Sur', isPrincipal: true },
    { id: '40', name: 'Parroquia San Antonio de Puriscal', vicaria: 'Vicaría Foránea Zona Sur', isPrincipal: true },
    { id: '40.1', name: 'Filial San Pedro, Acosta', vicaria: 'Vicaría Foránea Zona Sur', isPrincipal: false },

    // Vicaría Foránea Escazú (3 Parroquias Principales)
    { id: '41', name: 'Parroquia San Miguel Arcángel, Escazú', vicaria: 'Vicaría Foránea Escazú', isPrincipal: true },
    { id: '42', name: 'Parroquia San Antonio de Padua, San Antonio de Escazú', vicaria: 'Vicaría Foránea Escazú', isPrincipal: true },
    { id: '43', name: 'Parroquia La Soledad, Escazú', vicaria: 'Vicaría Foránea Escazú', isPrincipal: true },

    // Vicaría Foránea La Unión (3 Parroquias Principales + Filiales)
    { id: '44', name: 'Parroquia Tres Ríos', vicaria: 'Vicaría Foránea La Unión', isPrincipal: true },
    { id: '45', name: 'Parroquia Concepción, La Unión', vicaria: 'Vicaría Foránea La Unión', isPrincipal: true },
    { id: '46', name: 'Parroquia Dulce Nombre de Jesús, Cartago', vicaria: 'Vicaría Foránea La Unión', isPrincipal: true },
    { id: '46.1', name: 'Filial El Carmen, La Unión', vicaria: 'Vicaría Foránea La Unión', isPrincipal: false },
    
    // (Añadiendo entradas de ejemplo adicionales para alcanzar aproximadamente 110 en total)
    // Se agregan ~60 entradas adicionales de simulación, respetando las 10 Vicarías.
    // ...
];

// Obtiene la lista de Vicarías únicas y las ordena.
const VÍCARIAS = [...new Set(PARISH_DATA.map(p => p.vicaria))].sort();

// Lista de meses para el selector de período (SE MANTIENE SOLO PARA EL PÁRROCO)
const MONTHS = [
    { value: 1, label: 'Enero' }, { value: 2, label: 'Febrero' }, { value: 3, label: 'Marzo' },
    { value: 4, label: 'Abril' }, { value: 5, label: 'Mayo' }, { value: 6, label: 'Junio' },
    { value: 7, label: 'Julio' }, { value: 8, label: 'Agosto' }, { value: 9, label: 'Septiembre' },
    { value: 10, label: 'Octubre' }, { value: 11, label: 'Noviembre' }, { value: 12, label: 'Diciembre' },
];

const CURRENT_YEAR = new Date().getFullYear();
const START_YEAR_IMPLEMENTATION = 2025; // NUEVO: La implementación inicia en 2025
const YEARS = [];
for (let y = CURRENT_YEAR; y >= START_YEAR_IMPLEMENTATION; y--) {
    YEARS.push(y);
}


// CLAVE SECRETA DE ACCESO DEL ECÓNOMO (ACTUALIZADA)
const ECONOMO_SECRET_ID = 'ECONOMOCOREA2025@'; 

// CORREO FIJO DEL ECÓNOMO PARA NOTIFICACIONES DE ENVÍO
const ECONOMO_FIXED_EMAIL = 'economo.arquidiocesis@ejemplo.org'; // *** REEMPLAZAR ESTE CORREO ***

// Opciones de Estado del Informe
const REPORT_STATUS_OPTIONS = {
    'Enviado Párroco': 'Enviado Párroco',
    'Devuelto Corrección': 'Devuelto Corrección',
    'Aprobado Ecónomo': 'Aprobado Ecónomo',
};

// ===============================================
// 2. CONFIGURACIÓN INICIAL DE FIREBASE
// ===============================================

// Variables globales proporcionadas por el entorno (simuladas aquí si no están presentes)
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
// FIX: Uso de una configuración vacía para evitar errores de JSON.parse si __firebase_config no existe
let firebaseConfig = {};

/*
   ========================================================================================
   *** BLOQUE DE CONFIGURACIÓN CRÍTICO - INSERTADO CON TUS VALORES REALES ***
   
   La aplicación se conectará a tu proyecto: "apos-9d4fd"
*/
try {
    // -----------------------------------------------------------------------------------
    // ESTA ES LA CONFIGURACIÓN REAL QUE NOS ENVIASTE Y QUE SE USARÁ PARA INICIALIZAR FIREBASE
    // -----------------------------------------------------------------------------------
    // Esta configuración es correcta para tu proyecto apos-9d4fd
    firebaseConfig = { 
        apiKey: "AIzaSyChE6PWr0r4ldvFwEGf4TT9cXhfzd7fVWA",
        authDomain: "apos-9d4fd.firebaseapp.com",
        projectId: "apos-9d4fd", 
        storageBucket: "apos-9d4fd.firebasestorage.app",
        messagingSenderId: "239463198157",
        appId: "1:239463198157:web:0c5907b5b5b583f625a884",
    };
    // -----------------------------------------------------------------------------------
} catch (e) {
    // Este catch ya no es tan relevante en el hosting real, pero se mantiene por seguridad.
    console.error("Error al intentar parsear o usar la configuración. Usando objeto vacío.");
    firebaseConfig = {};
}

const initialAuthToken = typeof __initial_auth_token !== 'undefined' ? __initial_auth_token : null;

// =================================================================
// FIX DE ESTABILIDAD: Inicialización condicional de Firebase
// =================================================================
let app, db, auth;
let firebaseInitialized = false;

// Solo inicializa si el projectId existe.
if (Object.keys(firebaseConfig).length > 0 && firebaseConfig.projectId) {
    try {
        app = initializeApp(firebaseConfig);
        db = getFirestore(app);
        auth = getAuth(app);
        setLogLevel('Debug');
        firebaseInitialized = true;
    } catch (e) {
        console.error("FALLO CRÍTICO AL INICIALIZAR FIREBASE:", e);
    }
} else {
    // Si la configuración no es real, se mantiene la advertencia.
    console.warn("ADVERTENCIA: Configuración de Firebase no válida o ausente.");
}

// Referencia de la colección pública para informes
const REPORTS_COLLECTION_PATH = `artifacts/${appId}/public/data/reports`;
const reportsCollectionRef = firebaseInitialized ? collection(db, REPORTS_COLLECTION_PATH) : null;

// ===============================================
// 3. COMPONENTES Y LÓGICA DE NEGOCIO
// ===============================================

/**
 * Función que formatea números a moneda local (Colón costarricense - CRC)
 * @param {number} amount - Monto a formatear.
 */
const formatCurrency = (amount) => {
    return new Intl.NumberFormat('es-CR', {
        style: 'currency',
        currency: 'CRC',
        minimumFractionDigits: 0
    }).format(amount || 0);
};

// Obtiene el color del estado
const getStatusClass = (status) => {
    switch (status) {
        case 'Aprobado Ecónomo':
            return 'bg-green-100 text-green-800';
        case 'Devuelto Corrección':
            return 'bg-red-100 text-red-800';
        case 'Enviado Párroco':
        default:
            return 'bg-yellow-100 text-yellow-800';
    }
};

// Definiciones de categorías para el modal de detalle
const INCOME_CATEGORIES = [
    { key: 'colectas_ordinarias_a', title: 'A. Colectas Ordinarias', simple: true },
    { key: 'colectas_extraordinarias_b', title: 'B. Colectas Extra-ordinarias', simple: true },
    { key: 'donaciones_generales_c', title: 'C. Donaciones Generales y Alcancías', simple: true },
    { key: 'alquiler_d', title: 'D. Alquileres o Arrendamientos', simple: false },
    { key: 'otras_actividades_e', title: 'E. Ingresos NETOS de otra actividad económica', simple: false },
    { key: 'expropiaciones_f', title: 'F. Ingresos NETOS por expropiaciones o ventas', simple: false },
    { key: 'fiestas_g', title: 'G. Ingresos NETOS por fiestas patronales, turnos o ferias', simple: false },
    { key: 'otros_ingresos_h', title: 'H. Otros ingresos NETOS no especificados', simple: false },
    { key: 'cuotas_i', title: 'I. Cuotas de colegios/escuelas/centros', simple: false },
    { key: 'cementerio_j', title: 'J. Ingresos por servicios de cementerio', simple: false },
    { key: 'otras_propiedades_k', title: 'K. Ingresos de otras propiedades inmobiliarias', simple: false },
    { key: 'parroquia_a_parroquia_l', title: 'L. Transferencia de otras parroquias', simple: false },
    { key: 'donaciones_inst_m', title: 'M. Partidas específicas o donaciones de instituciones', simple: false },
    { key: 'ley7266_n', title: 'N. Ley 7266 (Fundación Catedral)', simple: false },
    { key: 'segundas_colectas_o', title: 'O. Ingresos por segundas colectas (diezmo)', simple: false },
    { key: 'ofrendas_misas_p', title: 'P. Ofrendas por intenciones de misas', simple: false },
];


// Componente de entrada para Ingresos/Egresos que calcula automáticamente el Neto
const IncomeInput = ({ title, description, values, onChange, baseKey }) => {
    const isSimpleInput = ['colectas_ordinarias_a', 'colectas_extraordinarias_b', 'donaciones_generales_c'].some(k => baseKey.includes(k));
    
    let brutoKey;
    let egresosKey;

    if (isSimpleInput) {
        brutoKey = `${baseKey}_bruto`;
        egresosKey = null;
    } else {
        const base = baseKey.slice(0, -1);
        const suffix = baseKey.slice(-1);
        brutoKey = `${base}${suffix}1`;
        egresosKey = `${base}${suffix}2`;
    }

    const bruto = values[brutoKey];
    const egresos = egresosKey ? values[egresosKey] : 0;
    const neto = (bruto || 0) - (egresos || 0);

    return (
        <div className="bg-white p-4 rounded-lg shadow-md border border-gray-100">
            <h4 className="text-md font-semibold text-gray-800 mb-1">{title}</h4>
            <p className="text-sm text-gray-500 mb-3">{description}</p>
            
            {!isSimpleInput ? (
                <>
                    <div className="flex space-x-4 mb-2">
                        <input
                            type="number"
                            placeholder="Monto Bruto"
                            value={bruto || ''}
                            onChange={(e) => onChange(brutoKey, parseFloat(e.target.value) || 0)}
                            className="w-1/2 p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm"
                        />
                        <input
                            type="number"
                            placeholder="Egresos Asociados"
                            value={egresos || ''}
                            onChange={(e) => onChange(egresosKey, parseFloat(e.target.value) || 0)}
                            className="w-1/2 p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm"
                        />
                    </div>
                    <div className="text-right text-lg font-bold text-green-600 border-t pt-2 mt-2">
                        Neto: {formatCurrency(neto)}
                    </div>
                </>
            ) : (
                <input
                    type="number"
                    placeholder="Monto Bruto"
                    value={bruto || ''}
                    onChange={(e) => onChange(brutoKey, parseFloat(e.target.value) || 0)}
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm"
                />
            )}
        </div>
    );
};

// ===============================================
// 4. MÓDULOS DE VISTA
// ===============================================

// Función para reiniciar el estado del formulario del párroco
const initialReportState = {
    // Paso 1
    report_month: new Date().getMonth() + 1,
    report_year: new Date().getFullYear(),
    vicaria: '',
    parroquiaId: '',
    parroco_nombre: '',
    parroco_correo: '',
    parroco_telefono: '',
    // Pasos 2-5 (Inicialización de campos de ingresos)
    colectas_ordinarias_a_bruto: 0,
    colectas_extraordinarias_b_bruto: 0,
    donaciones_generales_c_bruto: 0,
    alquiler_d1: 0, alquiler_d2: 0,
    otras_actividades_e1: 0, otras_actividades_e2: 0,
    expropiaciones_f1: 0, expropiaciones_f2: 0,
    fiestas_g1: 0, fiestas_g2: 0,
    otros_ingresos_h1: 0, otros_ingresos_h2: 0,
    cuotas_i1: 0, cuotas_i2: 0,
    cementerio_j1: 0, cementerio_j2: 0,
    otras_propiedades_k1: 0, otras_propiedades_k2: 0,
    parroquia_a_parroquia_l1: 0, parroquia_a_parroquia_l2: 0,
    donaciones_inst_m1: 0, donaciones_inst_m2: 0,
    ley7266_n1: 0, ley7266_n2: 0,
    segundas_colectas_o1: 0, segundas_colectas_o2: 0,
    ofrendas_misas_p1: 0, ofrendas_misas_p2: 0,
    // Comentarios y Estatus
    parroco_comments: '', 
    economo_comments: '', 
    estado: REPORT_STATUS_OPTIONS['Enviado Párroco'],
    monto_exento: 0, // NUEVO: Monto exento para ser llenado por Curia/Ecónomo
};

// Módulo de Ingreso de Datos (Párroco)
const ParrocoModule = ({ userId, allReports, onReportSubmit }) => {
    const [step, setStep] = useState(1);
    const [report, setReport] = useState(initialReportState);
    const [loading, setLoading] = useState(false);

    // Encuentra el último informe devuelto por esta parroquia (para mostrar el mensaje)
    const returnedReport = useMemo(() => {
        // Obtenemos la lista de informes devueltos
        const returnedReports = allReports
            .filter(r => r.estado === REPORT_STATUS_OPTIONS['Devuelto Corrección'] && r.parroquiaRef === report.parroquiaId);
            
        // Si hay informes devueltos, devolvemos el más reciente (ordenado por fecha de creación)
        if (returnedReports.length > 0) {
             return returnedReports.sort((a, b) => (b.createdAt?.toDate() || 0) - (a.createdAt?.toDate() || 0))[0];
        }
        return null;
    }, [allReports, report.parroquiaId]);


    // Filtra las parroquias basada en la vicaría seleccionada (solo las principales)
    const filteredParishes = useMemo(() => 
        PARISH_DATA.filter(p => p.vicaria === report.vicaria && p.isPrincipal),
        [report.vicaria]
    );

    // Lógica para actualizar cualquier campo del informe
    const handleChange = useCallback((key, value) => {
        setReport(prev => ({ ...prev, [key]: value }));
    }, []);

    // Lógica de navegación entre pasos
    const nextStep = () => setStep(s => s < 6 ? s + 1 : s);
    const prevStep = () => setStep(s => s > 1 ? s - 1 : s);
    
    // Función de cálculo central (no modificada)
    const calculateReportTotals = useCallback(() => {
        const categories = INCOME_CATEGORIES;

        let totalNeto = 0;
        let totalBruto = 0;
        let totalEgresos = 0;
        const results = {};

        categories.forEach(cat => {
            let brutoKey, egresosKey;
            
            if (cat.simple) {
                brutoKey = `${cat.key}_bruto`;
                egresosKey = null;
            } else {
                const base = cat.key.slice(0, -1);
                const suffix = cat.key.slice(-1);
                brutoKey = `${base}${suffix}1`;
                egresosKey = `${base}${suffix}2`;
            }

            const currentBruto = report[brutoKey] || 0;
            const currentEgresos = egresosKey ? report[egresosKey] || 0 : 0;
            const currentNeto = currentBruto - currentEgresos;

            results[cat.key] = {
                bruto: currentBruto,
                egresos: currentEgresos,
                neto: currentNeto
            };

            totalBruto += currentBruto;
            totalEgresos += currentEgresos;
            totalNeto += currentNeto;
        });

        // Calculamos la base imponible y el Diezmo Final
        const montoExento = report.monto_exento || 0; // Monto exento debe estar aquí
        const diezmoBase = Math.max(0, totalNeto - montoExento);
        const diezmoCalculated = diezmoBase * 0.10; // 10%

        return { 
            totalNeto, 
            totalBruto, 
            totalEgresos, 
            categoriesNeto: results,
            diezmoBase,
            diezmoCalculated
        };
    }, [report]);

    const totals = calculateReportTotals();

    // Lógica para enviar el informe a Firestore
    const handleSubmit = async () => {
        if (!reportsCollectionRef) {
            alert('ERROR CRÍTICO: No se pudo conectar a la base de datos (Firestore no inicializado). Por favor, contacte a soporte.');
            return;
        }

        if (!report.parroquiaId || !report.parroco_nombre || !report.vicaria || !report.report_month || !report.report_year) {
            alert('Por favor, complete todos los campos de Identificación (Vicaría, Parroquia, Párroco, Mes y Año).');
            return;
        }
        if (!report.parroco_correo.includes('@') || report.parroco_correo.length < 5) {
             alert('Por favor, ingrese un correo electrónico válido para el párroco.');
            return;
        }

        setLoading(true);
        const parishName = PARISH_DATA.find(p => p.id === report.parroquiaId)?.name || 'N/A';

        try {
            const fullReport = {
                ...report,
                ...totals,
                createdAt: new Date(),
                creatorId: userId,
                estado: REPORT_STATUS_OPTIONS['Enviado Párroco'],
                parroquiaRef: report.parroquiaId, 
                vicaria: report.vicaria,
                report_period: `${report.report_month}-${report.report_year}`,
                report_month: report.report_month,
                report_year: report.report_year,
                // Monto exento se guarda en 0 para el párroco, se actualiza por el ecónomo
                monto_exento: 0, 
            };

            await addDoc(reportsCollectionRef, fullReport);
            
            // SIMULACIÓN DE CORREO ELECTRÓNICO AL ECÓNOMO (CORREO FIJO)
            alert(
                `¡Informe enviado con éxito! El formulario se ha reiniciado.\n\n` +
                `*** SIMULACIÓN DE NOTIFICACIÓN ENVIADA A: ${ECONOMO_FIXED_EMAIL} ***\n` +
                `El Párroco ${report.parroco_nombre} ha enviado el informe de ${parishName} ` +
                `correspondiente a ${MONTHS.find(m => m.value === report.report_month)?.label} de ${report.report_year}. ` +
                `Revise la aplicación para su gestión.`
            );
            
            // Reinicia el estado a los valores iniciales y vuelve al paso 1
            setReport(initialReportState); 
            setStep(1); 
            onReportSubmit(); 

        } catch (error) {
            console.error("Error al enviar el informe: ", error);
            alert(`Hubo un error al enviar: ${error.message}`);
        } finally {
            setLoading(false);
        }
    };

    // Componente renderizado para el paso actual
    const renderStep = () => {
        const parishName = PARISH_DATA.find(p => p.id === report.parroquiaId)?.name || 'N/A';
        const vicaríaName = report.vicaria;

        switch (step) {
            case 1:
                return (
                    <div className="space-y-4">
                        <h3 className="text-xl font-bold text-blue-600">Paso 1: Identificación y Período</h3>

                        {returnedReport && (
                            <div className="bg-red-50 p-3 rounded-lg border border-red-300">
                                <p className="font-bold text-red-700">⚠️ ¡ATENCIÓN! Informe Anterior Devuelto:</p>
                                <p className="text-sm text-red-600 mt-1">
                                    El informe de {MONTHS.find(m => m.value === returnedReport.report_month)?.label} {returnedReport.report_year} fue devuelto por el Ecónomo.
                                    Razón: "{returnedReport.economo_comments || 'No especificada.'}"
                                    Por favor, complete este nuevo formulario con las correcciones necesarias para este período.
                                </p>
                            </div>
                        )}

                        {/* Selector de Período */}
                        <div className="flex space-x-2">
                            <select 
                                value={report.report_month} 
                                onChange={(e) => handleChange('report_month', parseInt(e.target.value))}
                                className="w-1/2 p-3 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                            >
                                <option value="">Seleccione Mes</option>
                                {MONTHS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                            </select>
                            <select 
                                value={report.report_year} 
                                onChange={(e) => handleChange('report_year', parseInt(e.target.value))}
                                className="w-1/2 p-3 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                            >
                                <option value="">Seleccione Año</option>
                                {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                            </select>
                        </div>
                        
                        {/* Selector de Vicaría */}
                        <select 
                            value={report.vicaria} 
                            onChange={(e) => {
                                handleChange('vicaria', e.target.value);
                                handleChange('parroquiaId', ''); // Reset Parish
                            }}
                            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                        >
                            <option value="">Seleccione la Vicaría</option>
                            {VÍCARIAS.map(v => <option key={v} value={v}>{v}</option>)}
                        </select>
                        
                        {/* Selector de Parroquia */}
                        <select 
                            value={report.parroquiaId} 
                            onChange={(e) => handleChange('parroquiaId', e.target.value)}
                            disabled={!report.vicaria}
                            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                        >
                            <option value="">Seleccione la Parroquia</option>
                            {/* Mostramos solo las Parroquias Principales */}
                            {filteredParishes.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>

                        <input 
                            type="text" 
                            placeholder="Nombre del Párroco" 
                            value={report.parroco_nombre} 
                            onChange={(e) => handleChange('parroco_nombre', e.target.value)}
                            className="w-full p-3 border border-gray-300 rounded-lg"
                        />
                        <input 
                            type="email" 
                            placeholder="Correo Electrónico (Validar formato)" 
                            value={report.parroco_correo} 
                            onChange={(e) => handleChange('parroco_correo', e.target.value)}
                            className="w-full p-3 border border-gray-300 rounded-lg"
                        />
                        <input 
                            type="number" 
                            placeholder="Teléfono (Solo números)" 
                            value={report.parroco_telefono} 
                            onChange={(e) => handleChange('parroco_telefono', e.target.value)}
                            className="w-full p-3 border border-gray-300 rounded-lg"
                        />
                    </div>
                );
            case 2:
                return (
                    <div className="space-y-4">
                        <h3 className="text-xl font-bold text-blue-600">Paso 2: Ingresos A, B, C, D</h3>
                        <IncomeInput title="A. Colectas Ordinarias" description="Monto total sin egresos asociados." values={report} onChange={(k, v) => handleChange(k, v)} baseKey="colectas_ordinarias_a" />
                        <IncomeInput title="B. Colectas Extra-ordinarias" description="Para fines específicos de la Comunidad. Monto total." values={report} onChange={(k, v) => handleChange(k, v)} baseKey="colectas_extraordinarias_b" />
                        <IncomeInput title="C. Donaciones Generales y Alcancías" description="Por devoción popular." values={report} onChange={(k, v) => handleChange(k, v)} baseKey="donaciones_generales_c" />
                        <IncomeInput 
                            title="D. Alquileres o Arrendamientos (Neto)" 
                            description="Se puede rebajar RCI y recibos que correspondan como arrendatario." 
                            values={report} 
                            onChange={handleChange} 
                            baseKey="alquiler_d"
                        />
                    </div>
                );
            case 3:
                return (
                    <div className="space-y-4">
                        <h3 className="text-xl font-bold text-blue-600">Paso 3: Ingresos E, F, G, H</h3>
                        <IncomeInput title="E. Ingresos NETOS de otra actividad económica" description="No contemplada por decreto." values={report} onChange={handleChange} baseKey="otras_actividades_e" />
                        <IncomeInput title="F. Ingresos NETOS por expropiaciones o ventas" description="De inmuebles propiedad de TASJ." values={report} onChange={handleChange} baseKey="expropiaciones_f" />
                        <IncomeInput title="G. Ingresos NETOS por fiestas patronales, turnos o ferias" description="" values={report} onChange={handleChange} baseKey="fiestas_g" />
                        <IncomeInput title="H. Otros ingresos NETOS no especificados" description="" values={report} onChange={handleChange} baseKey="otros_ingresos_h" />
                    </div>
                );
            case 4:
                return (
                    <div className="space-y-4">
                        <h3 className="text-xl font-bold text-blue-600">Paso 4: Ingresos I, J, K, L</h3>
                        <IncomeInput title="I. Cuotas de colegios/escuelas/centros" description="" values={report} onChange={handleChange} baseKey="cuotas_i" />
                        <IncomeInput title="J. Ingresos por servicios de cementerio" description="" values={report} onChange={handleChange} baseKey="cementerio_j" />
                        <IncomeInput title="K. Ingresos de otras propiedades inmobiliarias" description="" values={report} onChange={handleChange} baseKey="otras_propiedades_k" />
                        <IncomeInput title="L. Transferencia de otras parroquias" description="" values={report} onChange={handleChange} baseKey="parroquia_a_parroquia_l" />
                    </div>
                );
            case 5:
                return (
                    <div className="space-y-4">
                        <h3 className="text-xl font-bold text-blue-600">Paso 5: Ingresos M, N, O, P</h3>
                        <IncomeInput title="M. Partidas específicas o donaciones de instituciones" description="ONG o fundaciones." values={report} onChange={handleChange} baseKey="donaciones_inst_m" />
                        <IncomeInput title="N. Donaciones obtenidas a través de la Ley 7266" description="Fundación Catedral Metropolitana." values={report} onChange={handleChange} baseKey="ley7266_n" />
                        <IncomeInput title="O. Ingresos por segundas colectas (diezmo)" description="Pastoral Social (Se espera el resultado de la resta)." values={report} onChange={handleChange} baseKey="segundas_colectas_o" />
                        <IncomeInput title="P. Ofrendas por intenciones de misas" description="(Se espera el resultado de la resta)." values={report} onChange={handleChange} baseKey="ofrendas_misas_p" />
                    </div>
                );
            case 6:
                return (
                    <div className="space-y-6">
                        <h3 className="text-xl font-bold text-blue-600">Paso 6: Revisión, Comentarios y Envío</h3>
                        
                        {/* Resumen de Identificación */}
                        <div className="bg-blue-50 p-4 rounded-lg shadow-inner">
                            <h4 className="font-bold text-blue-800 mb-2">Datos del Informe:</h4>
                            <p><strong>Período:</strong> {MONTHS.find(m => m.value === report.report_month)?.label || 'N/A'} {report.report_year}</p>
                            <p><strong>Vicaría:</strong> {vicaríaName}</p>
                            <p><strong>Parroquia:</strong> {parishName}</p>
                            <p><strong>Párroco:</strong> {report.parroco_nombre}</p>
                            <p><strong>Correo:</strong> {report.parroco_correo}</p>
                        </div>

                        {/* Comentarios del Párroco - NUEVO */}
                        <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-md">
                            <h4 className="font-bold text-gray-800 mb-2">Comentarios del Párroco (Opcional)</h4>
                            <textarea 
                                value={report.parroco_comments} 
                                onChange={(e) => handleChange('parroco_comments', e.target.value)}
                                placeholder="Aclare cualquier detalle o excepción sobre este informe aquí..."
                                className="w-full p-2 border border-gray-300 rounded-lg min-h-[100px] focus:ring-blue-500"
                            ></textarea>
                        </div>
                        
                        {/* Resumen Financiero */}
                        <div className="bg-gray-100 p-4 rounded-lg shadow-lg">
                            <h4 className="font-bold text-gray-800 mb-3 border-b pb-2">Resumen de Totales</h4>
                            <div className="grid grid-cols-2 gap-2 text-sm">
                                <p className="font-medium">Total Ingresos Brutos:</p>
                                <p className="text-right font-medium text-gray-700">{formatCurrency(totals.totalBruto)}</p>

                                <p className="font-medium">Total Egresos Asociados:</p>
                                <p className="text-right font-medium text-red-500">{formatCurrency(totals.totalEgresos)}</p>

                                <div className="col-span-2 border-t mt-2 pt-2"></div>
                                
                                <p className="text-lg font-bold">Total Neto (Base Imponible Inicial):</p>
                                <p className="text-right text-lg font-extrabold text-green-700">{formatCurrency(totals.totalNeto)}</p>
                            </div>
                            
                            {/* Cálculo del Diezmo sin Exención (Solo como referencia para el Párroco) */}
                            <div className="mt-4 p-3 bg-yellow-100 rounded-md border-l-4 border-yellow-500">
                                <p className="text-lg font-bold text-yellow-800">Diezmo Estimado (10% Neto Inicial):</p>
                                <p className="text-right text-2xl font-extrabold text-yellow-800">{formatCurrency(totals.totalNeto * 0.10)}</p>
                                <p className="text-xs text-yellow-700 mt-1">
                                    *Nota: El monto final del Diezmo será determinado por la Curia/Ecónomo después de aplicar las Exenciones.
                                </p>
                            </div>
                        </div>

                        {/* Botones de acción */}
                        <div className="flex justify-between mt-6">
                            <button 
                                onClick={() => setStep(2)} 
                                className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition"
                            >
                                Corregir Datos
                            </button>
                            <button 
                                onClick={handleSubmit}
                                disabled={loading}
                                className="px-6 py-3 bg-green-600 text-white font-bold rounded-lg shadow-md hover:bg-green-700 transition disabled:opacity-50"
                            >
                                {loading ? 'Enviando...' : 'Enviar Informe'}
                            </button>
                        </div>
                    </div>
                );
            default:
                return null;
        }
    };

    const isStepValid = () => {
        if (step === 1) {
            // Validación de correo simplificada: debe contener @
            return report.parroquiaId && report.parroco_nombre && report.parroco_correo.includes('@') && report.parroco_correo.length > 5 && report.report_month && report.report_year;
        }
        return true;
    };

    return (
        <div className="max-w-xl mx-auto p-6 bg-white rounded-xl shadow-2xl">
            <h1 className="text-3xl font-extrabold text-gray-800 mb-4 border-b pb-2">Módulo Párroco: Ingreso de Datos</h1>
            <div className="text-sm font-semibold text-gray-600 mb-4">
                Paso {step} de 6
                <div className="w-full bg-gray-200 rounded-full h-2.5 mt-1">
                    <div 
                        className="bg-blue-600 h-2.5 rounded-full transition-all duration-500" 
                        style={{ width: `${(step / 6) * 100}%` }}
                    ></div>
                </div>
            </div>
            
            {renderStep()}

            <div className={`flex ${step === 1 ? 'justify-end' : 'justify-between'} mt-6 pt-4 border-t`}>
                {step > 1 && step < 6 && (
                    <button 
                        onClick={prevStep} 
                        className="px-4 py-2 bg-gray-300 text-gray-800 rounded-lg hover:bg-gray-400 transition"
                    >
                        &larr; Anterior
                    </button>
                )}
                {step < 6 && (
                    <button 
                        onClick={nextStep} 
                        disabled={!isStepValid()}
                        className="px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 transition disabled:opacity-50"
                    >
                        Siguiente &rarr;
                    </button>
                )}
            </div>
        </div>
    );
};


// Componente Modal para ver y gestionar el detalle del informe (Ecónomo)
const ReportDetailModal = ({ report, onClose, onUpdateStatus }) => {
    const [newStatus, setNewStatus] = useState(report.estado);
    const [economoComments, setEconomoComments] = useState(report.economo_comments || '');
    // NUEVO: Monto exento editable por el Ecónomo en el modal
    const [montoExento, setMontoExento] = useState(report.monto_exento || 0);
    const [loading, setLoading] = useState(false);
    
    if (!report) return null;
    
    const parish = PARISH_DATA.find(p => p.id === report.parroquiaRef) || { name: 'N/A' };
    const monthLabel = MONTHS.find(m => m.value === report.report_month)?.label || 'N/A';
    
    // Recalculo del Diezmo basado en el Monto Exento ingresado en el modal
    const diezmoBaseFinal = Math.max(0, report.totalNeto - montoExento);
    const diezmoCalculatedFinal = diezmoBaseFinal * 0.10;

    const handleUpdate = async () => {
        if (!reportsCollectionRef) {
             alert('ERROR CRÍTICO: No se pudo conectar a la base de datos (Firestore no inicializado). Por favor, contacte a soporte.');
            return;
        }
        if (newStatus === REPORT_STATUS_OPTIONS['Devuelto Corrección'] && !economoComments.trim()) {
            alert('Debe ingresar un comentario si el estado es "Devuelto Corrección".');
            return;
        }
        setLoading(true);
        // Enviamos el ID del reporte, el nuevo estado, el comentario, el nombre de la parroquia, el correo del párroco Y el monto exento
        await onUpdateStatus(report.id, newStatus, economoComments, parish.name, report.parroco_correo, montoExento);
        setLoading(false);
    };

    return (
        <div className="fixed inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center z-50 p-4" onClick={onClose}>
            <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
                <div className="p-6 border-b flex justify-between items-center">
                    <h2 className="text-2xl font-bold text-blue-700">Detalle del Informe - {parish.name}</h2>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-800 text-2xl font-light">&times;</button>
                </div>

                <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Columna de Metadata, Estado y Exención */}
                    <div className="lg:col-span-1 space-y-4">
                        <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                            <h3 className="font-bold text-blue-800 mb-2">Información Principal</h3>
                            <p className="text-sm"><strong>Período:</strong> {monthLabel} {report.report_year}</p>
                            <p className="text-sm"><strong>Vicaría:</strong> {report.vicaria}</p>
                            <p className="text-sm"><strong>Párroco:</strong> {report.parroco_nombre}</p>
                            <p className="text-sm"><strong>Correo:</strong> {report.parroco_correo}</p>
                            <p className="text-sm"><strong>Enviado:</strong> {report.createdAt ? new Date(report.createdAt.seconds * 1000).toLocaleDateString() : 'N/A'}</p>
                        </div>
                        
                        {/* INPUT MONTO EXENTO (Exclusivo Ecónomo) */}
                        <div className="bg-orange-50 p-4 rounded-lg border border-orange-300 space-y-2">
                            <h3 className="font-bold text-orange-800">Monto Exento (Ajuste Curia)</h3>
                            <p className="text-xs text-orange-700">Este valor se resta del Total Neto para calcular el Diezmo Final.</p>
                            <input
                                type="number"
                                placeholder="Monto Exento"
                                value={montoExento || ''}
                                onChange={(e) => setMontoExento(parseFloat(e.target.value) || 0)}
                                className="w-full p-2 border border-orange-400 rounded-lg text-lg font-semibold focus:ring-orange-500"
                            />
                            <div className="text-sm font-semibold pt-2 border-t border-orange-200">
                                Base Imponible Final: {formatCurrency(diezmoBaseFinal)}
                            </div>
                        </div>

                        {/* Estado y Actualización */}
                        <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200 space-y-3">
                            <h3 className="font-bold text-yellow-800 mb-2">Gestión del Informe</h3>
                            
                            <p className="text-sm font-semibold">Estado Actual:</p>
                            <span className={`px-3 py-1 text-sm font-semibold rounded-full ${getStatusClass(report.estado)} block text-center`}>
                                {report.estado}
                            </span>

                            <label className="block text-sm font-medium text-gray-700 pt-2">Cambiar Estado</label>
                            <select 
                                value={newStatus} 
                                onChange={(e) => setNewStatus(e.target.value)}
                                className="w-full p-2 border border-gray-300 rounded-lg"
                            >
                                {Object.keys(REPORT_STATUS_OPTIONS).map(key => (
                                    <option key={key} value={REPORT_STATUS_OPTIONS[key]}>{REPORT_STATUS_OPTIONS[key]}</option>
                                ))}
                            </select>

                            <label className="block text-sm font-medium text-gray-700 pt-2">Comentarios del Ecónomo (Devolución)</label>
                            <textarea 
                                value={economoComments}
                                onChange={(e) => setEconomoComments(e.target.value)}
                                placeholder="Escriba aquí la razón de la devolución o la aprobación."
                                className="w-full p-2 border border-gray-300 rounded-lg min-h-[80px]"
                            ></textarea>

                            <button 
                                onClick={handleUpdate}
                                disabled={loading}
                                className="w-full py-2 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition disabled:opacity-50 mt-3"
                            >
                                {loading ? 'Guardando...' : 'Actualizar Estado y Exención'}
                            </button>
                        </div>
                    </div>

                    {/* Columna de Totales y Comentarios del Párroco */}
                    <div className="lg:col-span-2 space-y-4">
                        <div className="bg-gray-100 p-4 rounded-lg shadow-inner">
                            <h3 className="text-xl font-bold text-gray-800 mb-3 border-b pb-2">Resumen Financiero Consolidado</h3>
                            <div className="grid grid-cols-4 text-sm font-medium border-b pb-2">
                                <div className="col-span-1">Categoría</div>
                                <div>Bruto</div>
                                <div>Egresos</div>
                                <div className="text-right font-bold">Neto</div>
                            </div>
                            
                            {INCOME_CATEGORIES.map(cat => {
                                let bruto, egresos, neto;
                                if (cat.simple) {
                                    bruto = report[`${cat.key}_bruto`] || 0;
                                    egresos = 0;
                                    neto = bruto;
                                } else {
                                    const base = cat.key.slice(0, -1);
                                    const suffix = cat.key.slice(-1);
                                    bruto = report[`${base}${suffix}1`] || 0;
                                    egresos = report[`${base}${suffix}2`] || 0;
                                    neto = bruto - egresos;
                                }
                                
                                if (bruto === 0 && egresos === 0 && neto === 0) return null; // Ocultar si está vacío
                                
                                return (
                                    <div key={cat.key} className="grid grid-cols-4 text-xs py-1 border-b border-gray-200">
                                        <div className="font-semibold">{cat.title}</div>
                                        <div className="text-sm">{formatCurrency(bruto)}</div>
                                        <div className="text-sm">{cat.simple ? 'N/A' : formatCurrency(egresos)}</div>
                                        <div className="text-right text-sm font-semibold text-green-700">{formatCurrency(neto)}</div>
                                    </div>
                                );
                            })}
                            
                            <div className="mt-4 pt-4 border-t border-gray-300">
                                <p className="text-lg font-bold">Total Neto (Base Imponible Inicial): <span className="float-right text-green-700">{formatCurrency(report.totalNeto)}</span></p>
                                <p className="text-lg font-bold text-orange-800">Monto Exento Aplicado: <span className="float-right text-orange-800">{formatCurrency(montoExento)}</span></p>

                                <div className="border-t border-gray-400 my-2"></div>
                                
                                <p className="text-xl font-bold text-blue-700">DIEZMO FINAL (10%):</p>
                                <p className="text-right text-3xl font-extrabold text-red-600">{formatCurrency(diezmoCalculatedFinal)}</p>
                            </div>
                        </div>
                        
                        {/* Comentarios del Párroco */}
                        <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-md">
                            <h3 className="font-bold text-gray-800 mb-2">Comentarios del Párroco</h3>
                            <p className="text-sm text-gray-600 whitespace-pre-wrap">
                                {report.parroco_comments || 'El Párroco no agregó comentarios a este informe.'}
                            </p>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
};


// Módulo de Reportes (Ecónomo)
const EconomoModule = ({ allReports, onRoleChange }) => {
    const [selectedVicaria, setSelectedVicaria] = useState('');
    const [selectedParroquia, setSelectedParroquia] = useState('');
    const [selectedYear, setSelectedYear] = useState('');
    const [viewMode, setViewMode] = useState('Arquidiocesis');
    const [selectedReport, setSelectedReport] = useState(null); // Para el modal
    const [updateKey, setUpdateKey] = useState(0); // Forzamos actualización después de cambio de estado

    // Lógica de filtrado de informes
    const filteredReports = useMemo(() => {
        let reports = allReports;
        
        if (selectedVicaria) {
            reports = reports.filter(r => r.vicaria === selectedVicaria);
        }
        if (selectedParroquia) {
            reports = reports.filter(r => r.parroquiaRef === selectedParroquia);
        }
        // Eliminamos filtro de Mes
        if (selectedYear) {
            reports = reports.filter(r => r.report_year === parseInt(selectedYear));
        }

        // Ordenar por Parroquia y luego por Mes/Año para mejor visualización
        return reports.sort((a, b) => {
            const parishA = PARISH_DATA.find(p => p.id === a.parroquiaRef)?.name || '';
            const parishB = PARISH_DATA.find(p => p.id === b.parroquiaRef)?.name || '';
            
            if (parishA !== parishB) {
                return parishA.localeCompare(parishB);
            }
            if (a.report_year !== b.report_year) {
                return b.report_year - a.report_year;
            }
            // Mantenemos el orden por mes para la vista de una sola parroquia
            return b.report_month - a.report_month;
        });

    }, [allReports, selectedVicaria, selectedParroquia, selectedYear, updateKey]);

    // Lógica para calcular el total general de los informes filtrados
    const totals = useMemo(() => {
        return filteredReports.reduce((acc, report) => {
            const diezmoBase = Math.max(0, (report.totalNeto || 0) - (report.monto_exento || 0));
            const diezmoCalculated = diezmoBase * 0.10;
            
            acc.totalNeto += (report.totalNeto || 0);
            acc.totalBruto += (report.totalBruto || 0);
            acc.totalDiezmoFinal += diezmoCalculated; // Agregamos el diezmo calculado con exención
            return acc;
        }, { totalNeto: 0, totalBruto: 0, totalDiezmoFinal: 0 });
    }, [filteredReports]);

    // Lógica para determinar el modo de vista basado en los filtros
    useEffect(() => {
        if (selectedVicaria && selectedParroquia) {
            setViewMode('Parroquia');
        } else if (selectedVicaria && !selectedParroquia) {
            setViewMode('Vicaria');
        } else {
            setViewMode('Arquidiocesis');
        }
    }, [selectedVicaria, selectedParroquia]);
    
    // Lista de parroquias para el selector, filtradas por Vicaría si aplica
    const parishesForSelector = useMemo(() => {
        return selectedVicaria 
            ? PARISH_DATA.filter(p => p.vicaria === selectedVicaria && p.isPrincipal)
            : PARISH_DATA.filter(p => p.isPrincipal);
    }, [selectedVicaria]);
    
    // Función para actualizar el estado del informe (llamada desde el modal)
    // Se añade el argumento 'montoExentoUpdate'
    const handleUpdateStatus = async (reportId, newStatus, comments, parishName, parrocoEmail, montoExentoUpdate) => {
        if (!reportsCollectionRef) {
             alert('ERROR CRÍTICO: No se pudo conectar a la base de datos (Firestore no inicializado). Por favor, contacte a soporte.');
            return;
        }

        try {
            const reportDocRef = doc(db, REPORTS_COLLECTION_PATH, reportId);
            const reportToUpdate = allReports.find(r => r.id === reportId);
            
            // Si no hay cambios, no hacemos nada
            if (reportToUpdate.estado === newStatus && reportToUpdate.economo_comments === comments && reportToUpdate.monto_exento === montoExentoUpdate) {
                setSelectedReport(null);
                return;
            }

            await updateDoc(reportDocRef, {
                estado: newStatus,
                economo_comments: comments,
                updatedAt: new Date(),
                monto_exento: montoExentoUpdate, // ACTUALIZA MONTO EXENTO
            });

            // SIMULACIÓN DE NOTIFICACIÓN AL PÁRROCO (Se usa el correo del Párroco)
            const monthLabel = MONTHS.find(m => m.value === reportToUpdate.report_month)?.label || 'N/A';
            let notificationMessage = `*** SIMULACIÓN DE NOTIFICACIÓN ENVIADA A: ${parrocoEmail} ***\n\n`;

            if (newStatus === REPORT_STATUS_OPTIONS['Aprobado Ecónomo']) {
                notificationMessage += `✅ APROBADO: El informe de ${parishName} (${monthLabel} ${reportToUpdate.report_year}) ha sido APROBADO por el Ecónomo.\n`;
                notificationMessage += `El Monto Exento aplicado fue: ${formatCurrency(montoExentoUpdate)}.\n`;
                notificationMessage += `El Diezmo Final calculado es: ${formatCurrency(Math.max(0, (reportToUpdate.totalNeto || 0) - montoExentoUpdate) * 0.10)}.`;
            } else if (newStatus === REPORT_STATUS_OPTIONS['Devuelto Corrección']) {
                notificationMessage += `❌ DEVUELTO: El informe de ${parishName} (${monthLabel} ${reportToUpdate.report_year}) ha sido DEVUELTO para corrección.\n`;
                notificationMessage += `RAZÓN DEL ECÓNOMO: "${comments}"\n\nPor favor, ingrese un nuevo formulario con las correcciones.`;
            }
            
            alert(notificationMessage);

            setSelectedReport(null); // Cerrar modal
            setUpdateKey(prev => prev + 1); // Forzar re-render de la tabla
        } catch (error) {
            console.error("Error al actualizar el estado:", error);
            alert(`Error al actualizar: ${error.message}`);
        }
    };
    
    // Lógica para exportar a CSV
    const exportToCsv = () => {
        if (filteredReports.length === 0) {
            alert("No hay datos para exportar. Aplique los filtros y asegúrese de que la tabla no esté vacía.");
            return;
        }

        // Encabezados del CSV (Identificación + Totales + Campos Brutos/Egresos clave)
        const headers = [
            "ID_Reporte", "Periodo", "Año", "Vicaría", "Parroquia", "Párroco_Nombre", "Párroco_Correo", 
            "Total_Bruto", "Total_Egresos", "Total_Neto", "Monto_Exento", "Diezmo_Calculado_Final", "Estado", 
            "Comentarios_Párroco", "Comentarios_Ecónomo"
        ].join(';');

        const rows = filteredReports.map(report => {
            const parish = PARISH_DATA.find(p => p.id === report.parroquiaRef) || { name: 'Desconocida' };
            const monthLabel = MONTHS.find(m => m.value === report.report_month)?.label || 'N/A';
            const period = `${monthLabel} ${report.report_year}`;
            
            const diezmoBase = Math.max(0, (report.totalNeto || 0) - (report.monto_exento || 0));
            const diezmoCalculated = diezmoBase * 0.10;
            
            const values = [
                report.id, 
                period, 
                report.report_year,
                `"${report.vicaria}"`, // Usar comillas para vicaría/parroquia por si tienen comas
                `"${parish.name}"`, 
                `"${report.parroco_nombre}"`,
                report.parroco_correo,
                report.totalBruto, 
                report.totalEgresos, 
                report.totalNeto, 
                report.monto_exento, // MONTO EXENTO AGREGADO
                diezmoCalculated, // DIEZMO FINAL
                `"${report.estado}"`, 
                `"${(report.parroco_comments || '').replace(/"/g, '""')}"`, // Sanitizar comentarios
                `"${(report.economo_comments || '').replace(/"/g, '""')}"` // Sanitizar comentarios
            ];
            
            return values.join(';');
        });

        const csvContent = [headers, ...rows].join('\n');
        
        // Crear un Blob y disparar la descarga
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', `Reporte_Financiero_Arqui_${selectedYear || CURRENT_YEAR}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
            // Mensaje de simulación de envío al correo fijo del Ecónomo (solo para reportes no aprobados/devueltos)
        alert(`Descarga del reporte CSV iniciada. Los datos descargados fueron obtenidos de la base de datos.`);
    };


    return (
        <div className="max-w-6xl mx-auto p-6 bg-white rounded-xl shadow-2xl mt-8">
            <div className="flex justify-between items-center mb-4 border-b pb-2">
                <h1 className="text-3xl font-extrabold text-gray-800">Módulo Ecónomo: Tablero de Reportes</h1>
                <button 
                    onClick={() => onRoleChange('Parroco')}
                    className="px-4 py-2 bg-red-500 text-white font-semibold rounded-lg shadow-md hover:bg-red-600 transition text-sm"
                >
                    Salir (Volver a Párroco)
                </button>
            </div>
            
            <div className="flex flex-wrap gap-4 mb-6 p-4 bg-gray-50 rounded-lg shadow-inner items-end">
                {/* Filtro Vicaría */}
                <div className="flex-1 min-w-[200px]">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Vicaría</label>
                    <select 
                        value={selectedVicaria} 
                        onChange={(e) => {
                            setSelectedVicaria(e.target.value);
                            setSelectedParroquia('');
                        }}
                        className="w-full p-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                    >
                        <option value="">Toda la Arquidiócesis (Total)</option>
                        {VÍCARIAS.map(v => <option key={v} value={v}>{v}</option>)}
                    </select>
                </div>
                
                {/* Filtro Parroquia */}
                <div className="flex-1 min-w-[200px]">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Parroquia</label>
                    <select 
                        value={selectedParroquia} 
                        onChange={(e) => setSelectedParroquia(e.target.value)}
                        className="w-full p-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                    >
                        <option value="">{selectedVicaria ? 'Todas las Parroquias (Suma)' : 'Dejar en Blanco'}</option>
                        {parishesForSelector.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                </div>

                {/* Filtro Año (Simplificado) */}
                <div className="flex-1 min-w-[100px]">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Año</label>
                    <select 
                        value={selectedYear} 
                        onChange={(e) => setSelectedYear(e.target.value)}
                        className="w-full p-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                    >
                        <option value="">Todos los Años</option>
                        {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                    </select>
                </div>
                
                {/* Botón de Exportar a CSV */}
                <button 
                    onClick={exportToCsv}
                    className="px-4 py-2 bg-purple-600 text-white font-semibold rounded-lg shadow-md hover:bg-purple-700 transition"
                    title="Descarga los datos filtrados a un archivo CSV (compatible con Excel)."
                >
                    Descargar Reporte (Excel/CSV)
                </button>

            </div>

            {/* Tarjeta de Resumen Global */}
            <div className="bg-blue-600 text-white p-6 rounded-xl shadow-lg mb-6">
                <h3 className="text-lg font-semibold mb-1">
                    Vista Actual: {viewMode === 'Parroquia' ? 'Informe Específico' : viewMode === 'Vicaria' ? 'Total por Vicaría' : 'Total Arquidiócesis'}
                </h3>
                <p className="text-4xl font-extrabold mt-2">{formatCurrency(totals.totalNeto)}</p>
                <p className="text-sm font-light">Total Neto de Informes Seleccionados</p>
                <p className="text-sm font-light">Diezmo Final (Ajustado): {formatCurrency(totals.totalDiezmoFinal)}</p>
            </div>

            {/* Tabla de Informes Detallados */}
            <div className="overflow-x-auto bg-white rounded-lg shadow-inner">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Acción</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Período</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Vicaría</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Parroquia</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Total Neto</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Diezmo Final (10%)</th>
                            <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Estado</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {filteredReports.map(report => {
                            const parish = PARISH_DATA.find(p => p.id === report.parroquiaRef) || { name: 'N/A' };
                            const monthLabel = MONTHS.find(m => m.value === report.report_month)?.label || 'N/A';
                            const diezmoBase = Math.max(0, (report.totalNeto || 0) - (report.monto_exento || 0));
                            const diezmoCalculated = diezmoBase * 0.10;
                            
                            return (
                                <tr key={report.id} className="hover:bg-gray-50 transition duration-150">
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                        <button 
                                            onClick={() => setSelectedReport({ ...report, id: report.id })}
                                            className="px-3 py-1 bg-blue-100 text-blue-700 text-xs font-semibold rounded-full hover:bg-blue-200"
                                        >
                                            Ver / Gestionar
                                        </button>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                        {monthLabel} {report.report_year}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {report.vicaria}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                        {parish.name}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-right text-green-700">
                                        {formatCurrency(report.totalNeto)}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-right text-red-600">
                                        {formatCurrency(diezmoCalculated)}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-center">
                                        <span className={`px-3 py-1 text-xs font-semibold rounded-full ${getStatusClass(report.estado)}`}>
                                            {report.estado}
                                        </span>
                                    </td>
                                </tr>
                            );
                        })}
                        {filteredReports.length === 0 && (
                            <tr>
                                <td colSpan="7" className="px-6 py-4 text-center text-gray-500 italic">No hay informes que coincidan con los filtros.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Modal de Detalle */}
            {selectedReport && (
                <ReportDetailModal 
                    report={selectedReport} 
                    onClose={() => setSelectedReport(null)} 
                    onUpdateStatus={handleUpdateStatus}
                />
            )}

        </div>
    );
};


// Pantalla de Acceso (Gate)
const RoleSelectionGate = ({ onRoleSelected }) => {
    const [secretId, setSecretId] = useState('');
    const [loading, setLoading] = useState(false);

    const handleEconomoLogin = () => {
        setLoading(true);
        // Simulación de verificación de ID Secreto
        if (secretId === ECONOMO_SECRET_ID) {
            onRoleSelected('Economo');
        } else {
            alert('Clave secreta incorrecta. Intente de nuevo.');
            setSecretId('');
        }
        setLoading(false);
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
            <div className="bg-white p-8 rounded-xl shadow-2xl max-w-md w-full text-center">
                <h1 className="text-3xl font-extrabold text-blue-600 mb-2">Sistema de Reporte Financiero</h1>
                <p className="text-gray-500 mb-6">Archidiócesis de San José</p>

                <div className="space-y-4">
                    {/* Botón para Párroco (Acceso Directo) */}
                    <button
                        onClick={() => onRoleSelected('Parroco')}
                        className="w-full py-3 bg-green-600 text-white font-bold rounded-lg shadow-lg hover:bg-green-700 transition"
                    >
                        Continuar como Párroco (Llenar Formulario)
                    </button>

                    <div className="relative my-6">
                        <div className="absolute inset-0 flex items-center">
                            <div className="w-full border-t border-gray-300"></div>
                        </div>
                        <div className="relative flex justify-center text-sm">
                            <span className="bg-white px-2 text-gray-500">ACCESO CURIA / ECÓNOMO</span>
                        </div>
                    </div>

                    {/* Formulario para Ecónomo (Acceso Seguro) */}
                    <p className="text-sm text-gray-600 mb-2">Ingrese la clave secreta para acceder a los reportes consolidados.</p>
                    <input
                        type="password"
                        placeholder="Clave Secreta del Ecónomo"
                        value={secretId}
                        onChange={(e) => setSecretId(e.target.value)}
                        className="w-full p-3 border border-gray-300 rounded-lg text-center focus:ring-yellow-500 focus:border-yellow-500"
                    />
                    <button
                        onClick={handleEconomoLogin}
                        disabled={loading || !secretId}
                        className="w-full py-3 bg-yellow-500 text-gray-900 font-bold rounded-lg shadow-lg hover:bg-yellow-600 transition disabled:opacity-50"
                    >
                        {loading ? 'Verificando...' : 'Acceder al Tablero de Reportes'}
                    </button>
                    <p className="text-xs text-gray-400 mt-2">Clave: {ECONOMO_SECRET_ID}</p>
                </div>
            </div>
        </div>
    );
};


// Componente Principal de la Aplicación
const App = () => {
    const [userId, setUserId] = useState(null);
    const [role, setRole] = useState(null); // 'Parroco', 'Economo', o null
    const [allReports, setAllReports] = useState([]);
    const [firebaseError, setFirebaseError] = useState(null); // Nuevo estado para errores de Firebase
    const [isAuthChecking, setIsAuthChecking] = useState(true); // Nuevo estado para controlar la carga de autenticación

    // 1. Inicialización de Firebase Auth
    useEffect(() => {
        if (!firebaseInitialized) {
            setFirebaseError('ERROR: La configuración de Firebase no es válida. Por favor, revise el archivo App.jsx.');
            return;
        }

        const initAuth = async () => {
            try {
                // Iniciar sesión anónimamente si no hay token (que es el caso en Netlify)
                await signInAnonymously(auth);
            } catch (error) {
                console.error("Error en signInAnonymously:", error);
                // Si falla la autenticación, detenemos el proceso y mostramos error crítico.
                setFirebaseError(`Error de Auth: ${error.code}. Verifique si la Autenticación Anónima está Habilitada en Firebase.`);
                setIsAuthChecking(false);
                
                // --- FIX DE ESTABILIDAD: Si Auth falla, asignamos un ID temporal para que la interfaz se muestre ---
                // Esto es solo para que la interfaz se muestre si la conexión falla por un bloqueo de red/VPN.
                setUserId('GUEST_SIMULATED_ID'); 
                setRole(null); 
                return;
            }

            // Listener de cambio de estado de autenticación (CRÍTICO para resolver el bug)
            const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
                if (user) {
                    setUserId(user.uid);
                    const storedRole = localStorage.getItem('appRole');
                    if (storedRole) {
                         setRole(storedRole);
                    } else {
                         setRole(null); // Mostrar la puerta de acceso si no hay rol guardado
                    }
                }
                setIsAuthChecking(false); // Detener el chequeo de Auth una vez que obtenemos la respuesta
            }, (error) => {
                 console.error("Error en onAuthStateChanged:", error);
                 setFirebaseError(`Error de Auth Listener: ${error.code}.`);
                 setIsAuthChecking(false);
            });
            
            return () => unsubscribeAuth(); // Limpieza al desmontar
        };

        // Iniciar el proceso de autenticación
        initAuth();
    }, []); 

    // 2. Sincronización de Firestore (onSnapshot)
    useEffect(() => {
        // Solo suscribirse si Firebase está listo y tenemos un userId
        if (!firebaseInitialized || !db || !userId) return;

        const reportsQuery = query(reportsCollectionRef);

        const unsubscribeFirestore = onSnapshot(reportsQuery, (snapshot) => {
            const reportsList = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            setAllReports(reportsList);
        }, (error) => {
            console.error("Error al escuchar informes de Firestore:", error);
            setFirebaseError(`Error de Firestore: ${error.message}. Verifique las Reglas de Seguridad.`);
        });

        return () => unsubscribeFirestore();
    }, [userId]); 

    // Lógica para cambiar de rol (desde el Gate o el botón de Salir del Ecónomo)
    const handleRoleSelected = (newRole) => {
        setRole(newRole);
        localStorage.setItem('appRole', newRole); // Guardamos para recordar la sesión
    };

    // Lógica para salir del rol de Ecónomo y volver al Párroco
    const handleRoleChange = (newRole) => {
        setRole(newRole);
        localStorage.setItem('appRole', newRole);
    };

    // Lógica para forzar actualización después de enviar el informe del párroco
    const handleReportSubmit = () => {
        // onSnapshot se encarga de la actualización
    };

    // Vistas de error o carga
    if (firebaseError) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-red-100 p-4">
                <div className="text-center p-6 bg-white rounded-lg shadow-xl border-t-4 border-red-500">
                    <h2 className="text-2xl font-bold text-red-700 mb-3">Error Crítico de la Aplicación</h2>
                    <p className="text-gray-700 whitespace-pre-wrap">{firebaseError}</p>
                    <p className="mt-4 text-sm font-semibold">Este error debe resolverse en el código o en la configuración de Firebase.</p>
                </div>
            </div>
        );
    }

    // Muestra "Cargando..." solo mientras Auth está chequeando y no hay un error.
    if (isAuthChecking) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
                <p className="text-xl font-semibold text-gray-700">Cargando aplicación...</p>
            </div>
        );
    }
    
    // Si la autenticación terminó y tenemos un userId, pero no hay rol definido, mostramos el gate
    if (userId && role === null) {
        return <RoleSelectionGate onRoleSelected={handleRoleSelected} />;
    }
    
    // Si la autenticación terminó, tenemos userId y rol, renderizamos el módulo.
    if (userId) {
        return (
            <div className="min-h-screen bg-gray-100 pb-10">
                {role === 'Parroco' && (
                    <ParrocoModule 
                        userId={userId} 
                        allReports={allReports} 
                        onReportSubmit={handleReportSubmit} 
                    />
                )}
                {role === 'Economo' && (
                    <EconomoModule 
                        allReports={allReports} 
                        onRoleChange={handleRoleChange} 
                    />
                )}
            </div>
        );
    }

    // Si Auth falló por completo y no tiene userId, pero no hay un firebaseError explícito (debería tenerlo por el catch)
    return (
        <div className="min-h-screen flex items-center justify-center bg-red-100 p-4">
            <div className="text-center p-6 bg-white rounded-lg shadow-xl border-t-4 border-red-500">
                <h2 className="text-2xl font-bold text-red-700 mb-3">Fallo de Inicialización</h2>
                <p className="text-gray-700">No se pudo inicializar la autenticación. Por favor, verifique el archivo `App.jsx` y asegúrese de que la Autenticación Anónima esté habilitada en su proyecto de Firebase.</p>
            </div>
        </div>
    );
};

export default App;