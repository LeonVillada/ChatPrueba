export function combinarMensajes(...grupos) {
  const mensajesPorId = new Map()

  grupos.flat().forEach((mensaje) => {
    mensajesPorId.set(mensaje.id, mensaje)
  })

  return Array.from(mensajesPorId.values()).sort(
    (primero, segundo) =>
      new Date(primero.fecha_envio).getTime() -
      new Date(segundo.fecha_envio).getTime(),
  )
}

export function obtenerIniciales(nombre) {
  return nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte.charAt(0).toUpperCase())
    .join('')
}

export function formatearHora(fecha) {
  const valor = new Date(fecha)

  if (Number.isNaN(valor.getTime())) {
    return ''
  }

  return new Intl.DateTimeFormat('es-CO', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(valor)
}

export function formatearFechaCompleta(fecha) {
  const valor = new Date(fecha)

  if (Number.isNaN(valor.getTime())) {
    return ''
  }

  return new Intl.DateTimeFormat('es-CO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(valor)
}

export function obtenerClaveDia(fecha) {
  const valor = new Date(fecha)

  if (Number.isNaN(valor.getTime())) {
    return ''
  }

  return `${valor.getFullYear()}-${valor.getMonth()}-${valor.getDate()}`
}
