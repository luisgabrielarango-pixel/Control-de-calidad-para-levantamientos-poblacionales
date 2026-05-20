import { useEffect, useMemo, useState } from 'react'
import {
  collection,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore'
import { db } from './firebase'
import { colombiaDepartments } from './data/colombiaLocations'
import './App.css'

const departments = colombiaDepartments

const educationLevels = [
  'Primaria',
  'Secundaria',
  'Técnico',
  'Tecnólogo',
  'Universitario',
  'Posgrado',
]

const interviewers = ['Encuestador 1', 'Encuestador 2', 'Encuestador 3', 'Encuestador 4']
const supervisor = 'Supervisor de validación'
const cycleStart = '2026-05-13'
const cycleEnd = '2026-05-20'

const initialSurveys = [
  ['Ana María Rojas', 'Cali', 'Valle del Cauca', '1999-04-12', 'Universitario', '2026-05-13', 'Mañana', 'Encuestador 1'],
  ['Carlos Andrés Mina', 'Palmira', 'Valle del Cauca', '1988-09-21', 'Técnico', '2026-05-13', 'Tarde', 'Encuestador 2'],
  ['Diana Carolina López', 'Guadalajara de Buga', 'Valle del Cauca', '1976-01-06', 'Secundaria', '2026-05-14', 'Mañana', 'Encuestador 3'],
  ['Julián Esteban Castro', 'Tuluá', 'Valle del Cauca', '2004-11-19', 'Tecnólogo', '2026-05-14', 'Tarde', 'Encuestador 4'],
  ['María Fernanda Díaz', 'Jamundí', 'Valle del Cauca', '1963-07-24', 'Primaria', '2026-05-15', 'Mañana', 'Encuestador 1'],
  ['Luis Eduardo Ortega', 'Popayán', 'Cauca', '1992-05-30', 'Universitario', '2026-05-15', 'Tarde', 'Encuestador 2'],
  ['Camila Alejandra Peña', 'Santander de Quilichao', 'Cauca', '2001-02-08', 'Técnico', '2026-05-16', 'Mañana', 'Encuestador 3'],
  ['Santiago Muñoz', 'Puerto Tejada', 'Cauca', '1981-10-16', 'Posgrado', '2026-05-16', 'Tarde', 'Encuestador 4'],
  ['Paola Andrea Gómez', 'Pasto', 'Nariño', '1970-06-11', 'Secundaria', '2026-05-17', 'Mañana', 'Encuestador 1'],
  ['Felipe Torres', 'Ipiales', 'Nariño', '1997-12-02', 'Tecnólogo', '2026-05-17', 'Tarde', 'Encuestador 2'],
  ['Laura Valentina Rosero', 'Tumaco', 'Nariño', '2006-03-20', 'Secundaria', '2026-05-18', 'Mañana', 'Encuestador 3'],
  ['Ricardo Pérez', 'Bogotá D.C.', 'Bogotá D.C.', '1985-08-14', 'Universitario', '2026-05-18', 'Tarde', 'Encuestador 4'],
  ['Natalia Herrera', 'Soacha', 'Cundinamarca', '1990-01-28', 'Posgrado', '2026-05-19', 'Mañana', 'Encuestador 1'],
  ['Miguel Ángel Arias', 'Chía', 'Cundinamarca', '1968-04-05', 'Primaria', '2026-05-19', 'Tarde', 'Encuestador 2'],
  ['Valeria Cárdenas', 'Cali', 'Valle del Cauca', '2002-09-09', 'Técnico', '2026-05-20', 'Mañana', 'Encuestador 3'],
  ['Óscar Iván Salazar', 'Palmira', 'Valle del Cauca', '1979-12-22', 'Tecnólogo', '2026-05-20', 'Tarde', 'Encuestador 4'],
  ['Mónica Patricia Ruiz', 'Popayán', 'Cauca', '1959-02-17', 'Secundaria', '2026-05-13', 'Mañana', 'Encuestador 1'],
  ['Andrés Felipe Mora', 'Pasto', 'Nariño', '1995-05-01', 'Universitario', '2026-05-14', 'Tarde', 'Encuestador 2'],
  ['Sandra Milena Vélez', 'Bogotá D.C.', 'Bogotá D.C.', '1983-03-13', 'Técnico', '2026-05-15', 'Mañana', 'Encuestador 3'],
  ['Juan Sebastián Bravo', 'Cali', 'Valle del Cauca', '2000-06-18', 'Universitario', '2026-05-16', 'Tarde', 'Encuestador 4'],
].map((row, index) => ({
  id: index + 1,
  name: row[0],
  city: row[1],
  department: row[2],
  birthDate: row[3],
  education: row[4],
  captureDate: row[5],
  shift: row[6],
  interviewer: row[7],
  supervisor,
}))

const emptyForm = {
  name: '',
  department: 'Valle del Cauca',
  city: 'Cali',
  birthDate: '',
  education: 'Secundaria',
  captureDate: cycleEnd,
  shift: 'Mañana',
  interviewer: 'Encuestador 1',
}

const surveysCollection = collection(db, 'surveys')

function getSurveyDocumentId(id) {
  return String(id).padStart(4, '0')
}

function normalizeSurvey(documentId, data) {
  return {
    id: Number(data.id || documentId),
    name: data.name || '',
    city: data.city || '',
    department: data.department || '',
    birthDate: data.birthDate || '',
    education: data.education || '',
    captureDate: data.captureDate || '',
    shift: data.shift || '',
    interviewer: data.interviewer || '',
    supervisor: data.supervisor || supervisor,
  }
}

function getAge(birthDate, referenceDate = cycleEnd) {
  const birth = new Date(`${birthDate}T00:00:00`)
  const reference = new Date(`${referenceDate}T00:00:00`)
  let age = reference.getFullYear() - birth.getFullYear()
  const monthDiff = reference.getMonth() - birth.getMonth()

  if (monthDiff < 0 || (monthDiff === 0 && reference.getDate() < birth.getDate())) {
    age -= 1
  }

  return age
}

function getAgeGroup(age) {
  if (age <= 24) return '18-24'
  if (age <= 35) return '25-35'
  if (age <= 55) return '36-55'
  return '56+'
}

function groupBy(items, keyGetter) {
  return items.reduce((accumulator, item) => {
    const key = keyGetter(item)
    accumulator[key] = (accumulator[key] || 0) + 1
    return accumulator
  }, {})
}

function asRows(object) {
  return Object.entries(object).sort(([a], [b]) => a.localeCompare(b))
}

function csvEscape(value) {
  const text = String(value ?? '')
  return `"${text.replaceAll('"', '""')}"`
}

function downloadBlob(filename, type, content) {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

function buildCsv(records) {
  const headers = [
    'id',
    'nombre',
    'ciudad',
    'departamento',
    'fecha_nacimiento',
    'edad',
    'grupo_etario',
    'escolaridad',
    'fecha_captura',
    'jornada',
    'encuestador',
    'supervisor',
  ]

  const rows = records.map((survey) => {
    const age = getAge(survey.birthDate)
    return [
      survey.id,
      survey.name,
      survey.city,
      survey.department,
      survey.birthDate,
      age,
      getAgeGroup(age),
      survey.education,
      survey.captureDate,
      survey.shift,
      survey.interviewer,
      survey.supervisor,
    ]
  })

  return `\uFEFF${[headers, ...rows].map((row) => row.map(csvEscape).join(';')).join('\r\n')}`
}

function buildTxt(records) {
  return records
    .map((survey) => {
      const age = getAge(survey.birthDate)
      return [
        `ID: ${survey.id}`,
        `Nombre: ${survey.name}`,
        `Residencia: ${survey.city}, ${survey.department}`,
        `Edad: ${age} (${getAgeGroup(age)})`,
        `Escolaridad: ${survey.education}`,
        `Captura: ${survey.captureDate} - ${survey.shift}`,
        `Responsable: ${survey.interviewer} / ${survey.supervisor}`,
      ].join(' | ')
    })
    .join('\n')
}

function escapeXml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}

function worksheetXml(rows) {
  const xmlRows = rows
    .map((row) => {
      const cells = row
        .map((value) => `<c t="inlineStr"><is><t>${escapeXml(value)}</t></is></c>`)
        .join('')
      return `<row>${cells}</row>`
    })
    .join('')

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${xmlRows}</sheetData></worksheet>`
}

function crc32(bytes) {
  let crc = -1

  for (const byte of bytes) {
    crc ^= byte
    for (let index = 0; index < 8; index += 1) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1))
    }
  }

  return (crc ^ -1) >>> 0
}

function uint16(value) {
  return [value & 255, (value >>> 8) & 255]
}

function uint32(value) {
  return [value & 255, (value >>> 8) & 255, (value >>> 16) & 255, (value >>> 24) & 255]
}

function createZip(files) {
  const encoder = new TextEncoder()
  const localParts = []
  const centralParts = []
  let offset = 0

  files.forEach((file) => {
    const nameBytes = encoder.encode(file.name)
    const data = encoder.encode(file.content)
    const crc = crc32(data)
    const localHeader = new Uint8Array([
      ...uint32(0x04034b50),
      ...uint16(20),
      ...uint16(0),
      ...uint16(0),
      ...uint16(0),
      ...uint16(0),
      ...uint32(crc),
      ...uint32(data.length),
      ...uint32(data.length),
      ...uint16(nameBytes.length),
      ...uint16(0),
      ...nameBytes,
    ])

    localParts.push(localHeader, data)

    const centralHeader = new Uint8Array([
      ...uint32(0x02014b50),
      ...uint16(20),
      ...uint16(20),
      ...uint16(0),
      ...uint16(0),
      ...uint16(0),
      ...uint16(0),
      ...uint32(crc),
      ...uint32(data.length),
      ...uint32(data.length),
      ...uint16(nameBytes.length),
      ...uint16(0),
      ...uint16(0),
      ...uint16(0),
      ...uint16(0),
      ...uint32(0),
      ...uint32(offset),
      ...nameBytes,
    ])

    centralParts.push(centralHeader)
    offset += localHeader.length + data.length
  })

  const centralSize = centralParts.reduce((total, part) => total + part.length, 0)
  const endRecord = new Uint8Array([
    ...uint32(0x06054b50),
    ...uint16(0),
    ...uint16(0),
    ...uint16(files.length),
    ...uint16(files.length),
    ...uint32(centralSize),
    ...uint32(offset),
    ...uint16(0),
  ])

  return new Blob([...localParts, ...centralParts, endRecord], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
}

function downloadXlsx(records, metrics) {
  const surveyRows = [
    ['ID', 'Nombre', 'Ciudad', 'Departamento', 'Fecha nacimiento', 'Edad', 'Grupo etario', 'Escolaridad', 'Fecha captura', 'Jornada', 'Encuestador', 'Supervisor'],
    ...records.map((survey) => {
      const age = getAge(survey.birthDate)
      return [
        survey.id,
        survey.name,
        survey.city,
        survey.department,
        survey.birthDate,
        age,
        getAgeGroup(age),
        survey.education,
        survey.captureDate,
        survey.shift,
        survey.interviewer,
        survey.supervisor,
      ]
    }),
  ]

  const metricRows = [
    ['Métrica', 'Valor'],
    ['Total encuestas', metrics.total],
    ['Ciudades cubiertas', metrics.cityRows.length],
    ['Departamentos cubiertos', metrics.departmentRows.length],
    ['Jornada mañana', metrics.shiftRows.find(([key]) => key === 'Mañana')?.[1] || 0],
    ['Jornada tarde', metrics.shiftRows.find(([key]) => key === 'Tarde')?.[1] || 0],
    [],
    ['Departamento', 'Encuestas'],
    ...metrics.departmentRows,
    [],
    ['Fecha captura', 'Encuestas'],
    ...metrics.dateRows,
  ]

  const files = [
    {
      name: '[Content_Types].xml',
      content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
    },
    {
      name: '_rels/.rels',
      content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    },
    {
      name: 'xl/workbook.xml',
      content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Encuestas" sheetId="1" r:id="rId1"/><sheet name="Indicadores" sheetId="2" r:id="rId2"/></sheets></workbook>',
    },
    {
      name: 'xl/_rels/workbook.xml.rels',
      content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/></Relationships>',
    },
    { name: 'xl/worksheets/sheet1.xml', content: worksheetXml(surveyRows) },
    { name: 'xl/worksheets/sheet2.xml', content: worksheetXml(metricRows) },
  ]

  const url = URL.createObjectURL(createZip(files))
  const link = document.createElement('a')
  link.href = url
  link.download = 'encuestas.xlsx'
  link.click()
  URL.revokeObjectURL(url)
}

function validateForm(form) {
  const errors = {}
  const validCities = departments[form.department] || []
  const age = form.birthDate ? getAge(form.birthDate) : 0

  if (!form.name.trim()) errors.name = 'Registra un nombre para identificar la encuesta.'
  if (!validCities.includes(form.city)) errors.city = 'La ciudad no corresponde al departamento seleccionado.'
  if (!form.birthDate) errors.birthDate = 'La fecha de nacimiento es obligatoria.'
  if (form.birthDate && (age < 18 || age > 95)) errors.birthDate = 'La edad debe estar entre 18 y 95 años.'
  if (!form.captureDate) errors.captureDate = 'La fecha de captura es obligatoria.'
  if (form.captureDate < cycleStart || form.captureDate > cycleEnd) {
    errors.captureDate = `La captura debe estar entre ${cycleStart} y ${cycleEnd}.`
  }

  return errors
}

function MetricCard({ label, value, helper }) {
  return (
    <article className="metric-card">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{helper}</small>
    </article>
  )
}

function BarList({ rows }) {
  const max = Math.max(...rows.map(([, value]) => value), 1)

  return (
    <div className="bar-list">
      {rows.map(([label, value]) => (
        <div className="bar-row" key={label}>
          <span>{label}</span>
          <div className="bar-track">
            <div className="bar-fill" style={{ width: `${(value / max) * 100}%` }} />
          </div>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  )
}

function App() {
  const [surveys, setSurveys] = useState(initialSurveys)
  const [form, setForm] = useState(emptyForm)
  const [errors, setErrors] = useState({})
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [dbStatus, setDbStatus] = useState('Conectando con Firebase...')

  useEffect(() => {
    async function loadSurveys() {
      try {
        const snapshot = await getDocs(query(surveysCollection, orderBy('id', 'desc')))

        if (snapshot.empty) {
          await Promise.all(
            initialSurveys.map((survey) =>
              setDoc(doc(surveysCollection, getSurveyDocumentId(survey.id)), {
                ...survey,
                createdAt: serverTimestamp(),
              }),
            ),
          )
          setSurveys(initialSurveys)
          setDbStatus('Firebase conectado. Se cargaron los 20 datos iniciales en Firestore.')
          return
        }

        setSurveys(snapshot.docs.map((surveyDoc) => normalizeSurvey(surveyDoc.id, surveyDoc.data())))
        setDbStatus('Firebase conectado. Datos cargados desde Firestore.')
      } catch (error) {
        console.error(error)
        setDbStatus('No se pudo leer Firebase. Se muestran los datos locales del prototipo.')
      } finally {
        setIsLoading(false)
      }
    }

    loadSurveys()
  }, [])

  const enrichedSurveys = useMemo(
    () =>
      surveys.map((survey) => {
        const age = getAge(survey.birthDate)
        return { ...survey, age, ageGroup: getAgeGroup(age) }
      }),
    [surveys],
  )

  const metrics = useMemo(() => {
    const byCity = groupBy(enrichedSurveys, (survey) => `${survey.city}, ${survey.department}`)
    const byDepartment = groupBy(enrichedSurveys, (survey) => survey.department)
    const byEducation = groupBy(enrichedSurveys, (survey) => survey.education)
    const byDate = groupBy(enrichedSurveys, (survey) => survey.captureDate)
    const byShift = groupBy(enrichedSurveys, (survey) => survey.shift)
    const byInterviewer = groupBy(enrichedSurveys, (survey) => survey.interviewer)

    return {
      total: enrichedSurveys.length,
      cityRows: asRows(byCity),
      departmentRows: asRows(byDepartment),
      educationRows: asRows(byEducation),
      dateRows: asRows(byDate),
      shiftRows: asRows(byShift),
      interviewerRows: asRows(byInterviewer),
      matrixRows: enrichedSurveys.reduce((accumulator, survey) => {
        const key = `${survey.education} | ${survey.city} | ${survey.department} | ${survey.ageGroup}`
        accumulator[key] = (accumulator[key] || 0) + 1
        return accumulator
      }, {}),
    }
  }, [enrichedSurveys])

  const handleChange = (event) => {
    const { name, value } = event.target

    setForm((current) => {
      if (name === 'department') {
        return { ...current, department: value, city: departments[value][0] }
      }

      return { ...current, [name]: value }
    })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const nextErrors = validateForm(form)
    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) return

    const nextSurvey = {
      id: Math.max(...surveys.map((survey) => survey.id), 0) + 1,
      ...form,
      name: form.name.trim(),
      supervisor,
    }

    setIsSaving(true)

    try {
      await setDoc(doc(surveysCollection, getSurveyDocumentId(nextSurvey.id)), {
        ...nextSurvey,
        createdAt: serverTimestamp(),
      })
      setSurveys((current) => [nextSurvey, ...current])
      setForm(emptyForm)
      setDbStatus('Encuesta guardada correctamente en Firebase.')
    } catch (error) {
      console.error(error)
      setSurveys((current) => [
        {
          ...nextSurvey,
          id: Math.max(...current.map((survey) => survey.id), 0) + 1,
        },
        ...current,
      ])
      setDbStatus('No se pudo guardar en Firebase. La encuesta quedó temporalmente en pantalla.')
    } finally {
      setIsSaving(false)
    }
  }

  const exportCsv = () => downloadBlob('encuestas.csv', 'text/csv;charset=utf-8', buildCsv(enrichedSurveys))
  const exportTxt = () => downloadBlob('encuestas.txt', 'text/plain;charset=utf-8', buildTxt(enrichedSurveys))

  const matrixRows = asRows(metrics.matrixRows)
  const formAge = form.birthDate ? getAge(form.birthDate) : null

  return (
    <main className="app-shell">
      <header className="app-header">
        <div>
          <p className="eyebrow">Gestión y análisis de encuestas</p>
          <h1>Control de calidad para levantamientos poblacionales</h1>
          <p className="intro">
            Prototipo funcional para capturar, validar, consolidar y analizar encuestas sin registrar datos sensibles como documento o fecha de expedición.
          </p>
        </div>
        <div className="header-panel">
          <span>Ciclo activo</span>
          <strong>{cycleStart} / {cycleEnd}</strong>
          <small>4 encuestadores y 1 supervisor</small>
        </div>
      </header>

      <section className="database-status" aria-live="polite">
        <strong>Base de datos:</strong>
        <span>{isLoading ? 'Cargando encuestas...' : dbStatus}</span>
      </section>

      <section className="metrics-grid" aria-label="Resumen general">
        <MetricCard label="Encuestas válidas" value={metrics.total} helper="Incluye 20 datos ficticios iniciales" />
        <MetricCard label="Departamentos" value={metrics.departmentRows.length} helper="Residencia y nacimiento" />
        <MetricCard label="Ciudades" value={metrics.cityRows.length} helper="Asignación validada" />
        <MetricCard label="Rango de fechas" value={metrics.dateRows.length} helper="Capturas consolidadas" />
      </section>

      <section className="workspace">
        <form className="survey-form" onSubmit={handleSubmit}>
          <div className="section-heading">
            <p className="eyebrow">Captura</p>
            <h2>Nueva encuesta</h2>
          </div>

          <label>
            Nombre de referencia
            <input name="name" value={form.name} onChange={handleChange} placeholder="Ej. Andrea Valencia" />
            {errors.name && <small className="error">{errors.name}</small>}
          </label>

          <div className="field-grid">
            <label>
              Departamento
              <select name="department" value={form.department} onChange={handleChange}>
                {Object.keys(departments).map((department) => (
                  <option key={department}>{department}</option>
                ))}
              </select>
            </label>
            <label>
              Ciudad
              <select name="city" value={form.city} onChange={handleChange}>
                {departments[form.department].map((city) => (
                  <option key={city}>{city}</option>
                ))}
              </select>
              {errors.city && <small className="error">{errors.city}</small>}
            </label>
          </div>

          <div className="field-grid">
            <label>
              Fecha de nacimiento
              <input name="birthDate" type="date" value={form.birthDate} onChange={handleChange} max="2008-05-20" />
              {formAge && <small>Edad calculada: {formAge} años</small>}
              {errors.birthDate && <small className="error">{errors.birthDate}</small>}
            </label>
            <label>
              Grupo de escolaridad
              <select name="education" value={form.education} onChange={handleChange}>
                {educationLevels.map((level) => (
                  <option key={level}>{level}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="field-grid">
            <label>
              Fecha de captura
              <input name="captureDate" type="date" value={form.captureDate} onChange={handleChange} min={cycleStart} max={cycleEnd} />
              {errors.captureDate && <small className="error">{errors.captureDate}</small>}
            </label>
            <label>
              Jornada
              <select name="shift" value={form.shift} onChange={handleChange}>
                <option>Mañana</option>
                <option>Tarde</option>
              </select>
            </label>
          </div>

          <div className="field-grid">
            <label>
              Encuestador
              <select name="interviewer" value={form.interviewer} onChange={handleChange}>
                {interviewers.map((interviewer) => (
                  <option key={interviewer}>{interviewer}</option>
                ))}
              </select>
            </label>
            <label>
              Supervisor
              <input value={supervisor} readOnly />
            </label>
          </div>

          <button type="submit" disabled={isSaving}>
            {isSaving ? 'Guardando...' : 'Registrar encuesta'}
          </button>
          <p className="privacy-note">El formulario omite documento y fecha de expedición para proteger datos sensibles.</p>
        </form>

        <section className="panel">
          <div className="section-heading">
            <p className="eyebrow">Exportación</p>
            <h2>Archivos para análisis externo</h2>
          </div>
          <div className="export-actions">
            <button type="button" onClick={exportTxt}>Descargar TXT</button>
            <button type="button" onClick={exportCsv}>Descargar CSV</button>
            <button type="button" onClick={() => downloadXlsx(enrichedSurveys, metrics)}>Descargar XLSX</button>
          </div>

          <div className="quality-list">
            <h3>Validaciones de calidad</h3>
            <ul>
              <li>Ciudades dependientes del departamento seleccionado.</li>
              <li>Fechas estandarizadas en formato ISO: AAAA-MM-DD.</li>
              <li>Clasificación automática por edad: 18-24, 25-35, 36-55 y 56+.</li>
              <li>Seguimiento de productividad por encuestador y jornada.</li>
            </ul>
          </div>
        </section>
      </section>

      <section className="analytics-grid">
        <article className="panel">
          <div className="section-heading">
            <p className="eyebrow">Distribución</p>
            <h2>Encuestas por departamento</h2>
          </div>
          <BarList rows={metrics.departmentRows} />
        </article>

        <article className="panel">
          <div className="section-heading">
            <p className="eyebrow">Captura</p>
            <h2>Encuestas por fecha</h2>
          </div>
          <BarList rows={metrics.dateRows} />
        </article>

        <article className="panel">
          <div className="section-heading">
            <p className="eyebrow">Equipo</p>
            <h2>Productividad por encuestador</h2>
          </div>
          <BarList rows={metrics.interviewerRows} />
        </article>

        <article className="panel">
          <div className="section-heading">
            <p className="eyebrow">Escolaridad</p>
            <h2>Nivel educativo</h2>
          </div>
          <BarList rows={metrics.educationRows} />
        </article>
      </section>

      <section className="table-section">
        <div className="section-heading">
          <p className="eyebrow">Tabla dinámica</p>
          <h2>Escolaridad por ciudad, departamento y grupo etario</h2>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Escolaridad</th>
                <th>Ciudad</th>
                <th>Departamento</th>
                <th>Grupo etario</th>
                <th>Cantidad</th>
              </tr>
            </thead>
            <tbody>
              {matrixRows.map(([key, value]) => {
                const [education, city, department, ageGroup] = key.split(' | ')
                return (
                  <tr key={key}>
                    <td>{education}</td>
                    <td>{city}</td>
                    <td>{department}</td>
                    <td>{ageGroup}</td>
                    <td>{value}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="table-section">
        <div className="section-heading">
          <p className="eyebrow">Base consolidada</p>
          <h2>Registros capturados</h2>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Nombre</th>
                <th>Residencia</th>
                <th>Edad</th>
                <th>Escolaridad</th>
                <th>Captura</th>
                <th>Responsable</th>
              </tr>
            </thead>
            <tbody>
              {enrichedSurveys.map((survey) => (
                <tr key={survey.id}>
                  <td>{survey.id}</td>
                  <td>{survey.name}</td>
                  <td>{survey.city}, {survey.department}</td>
                  <td>{survey.age} / {survey.ageGroup}</td>
                  <td>{survey.education}</td>
                  <td>{survey.captureDate} - {survey.shift}</td>
                  <td>{survey.interviewer}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  )
}

export default App
