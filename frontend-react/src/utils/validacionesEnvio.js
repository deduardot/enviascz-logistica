export const REGEX_TELEFONO_BOLIVIA = /^[67]\d{7}$/
export const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const TIPOS_CLIENTE = ['particular', 'empresa', 'emprendimiento']
export const TIPOS_TARIFA = ['estandar', 'express', 'fragil', 'contraentrega']
export const MEDIOS_PAGO = ['efectivo', 'qr_banco', 'billetera_movil']

export function esTelefonoBolivianoValido(telefono) {
  return REGEX_TELEFONO_BOLIVIA.test(String(telefono ?? '').trim())
}

export function validarPesoKg(peso) {
  if (peso === '' || peso === null || peso === undefined) {
    return 'El peso del paquete es obligatorio.'
  }

  const valor = Number(peso)
  if (!Number.isFinite(valor)) {
    return 'El peso debe ser un valor numérico válido.'
  }

  if (valor < 0.1) {
    return 'El peso mínimo permitido es de 0.1 kg.'
  }

  if (valor > 500) {
    return 'El peso máximo permitido es de 500 kg.'
  }

  return null
}

export function validarLogin(datos = {}) {
  const errores = {}
  const email = String(datos.email ?? '').trim()
  const password = String(datos.password ?? '')

  if (!email) {
    errores.email = 'El correo electrónico es obligatorio.'
  } else if (!REGEX_EMAIL.test(email)) {
    errores.email = 'Debe ingresar un correo electrónico válido.'
  }

  if (!password) {
    errores.password = 'La contraseña es obligatoria.'
  } else if (password.length < 6) {
    errores.password = 'La contraseña debe tener al menos 6 caracteres.'
  }

  return errores
}

export function validarCliente(datos = {}) {
  const errores = {}

  if (!TIPOS_CLIENTE.includes(String(datos.tipo_cliente ?? ''))) {
    errores.tipo_cliente = 'Seleccione un tipo de cliente válido (particular, empresa o emprendimiento).'
  }

  if (!String(datos.nombre_razon_social ?? '').trim()) {
    errores.nombre_razon_social = 'El nombre o razón social es obligatorio.'
  } else if (String(datos.nombre_razon_social).trim().length > 150) {
    errores.nombre_razon_social = 'El nombre o razón social no puede superar los 150 caracteres.'
  }

  if (!String(datos.documento_ci_nit ?? '').trim()) {
    errores.documento_ci_nit = 'El número de CI o NIT es obligatorio.'
  }

  if (!String(datos.telefono ?? '').trim()) {
    errores.telefono = 'El teléfono es obligatorio.'
  } else if (!esTelefonoBolivianoValido(datos.telefono)) {
    errores.telefono = 'El teléfono debe tener exactamente 8 dígitos de Bolivia e iniciar con 6 o 7.'
  }

  if (!String(datos.departamento ?? '').trim()) {
    errores.departamento = 'El departamento es obligatorio.'
  }

  if (!String(datos.direccion_referencia ?? '').trim()) {
    errores.direccion_referencia = 'La dirección de referencia es obligatoria.'
  }

  return errores
}

export function validarDestino(datos = {}) {
  const errores = {}

  if (!String(datos.departamento ?? '').trim()) {
    errores.departamento = 'El departamento es obligatorio.'
  }

  if (!String(datos.localidad ?? '').trim()) {
    errores.localidad = 'La localidad es obligatoria.'
  }

  const tarifa = Number(datos.tarifa_base)
  if (datos.tarifa_base === '' || datos.tarifa_base === null || datos.tarifa_base === undefined) {
    errores.tarifa_base = 'La tarifa base es obligatoria.'
  } else if (!Number.isFinite(tarifa) || tarifa < 1 || tarifa > 99999.99) {
    errores.tarifa_base = 'La tarifa base debe ser un monto entre Bs. 1.00 y Bs. 99999.99.'
  }

  const dias = Number(datos.dias_estimados)
  if (datos.dias_estimados === '' || datos.dias_estimados === null || datos.dias_estimados === undefined) {
    errores.dias_estimados = 'Los días estimados son obligatorios.'
  } else if (!Number.isInteger(dias) || dias < 1 || dias > 30) {
    errores.dias_estimados = 'Los días estimados deben ser un número entero entre 1 y 30.'
  }

  return errores
}

export function validarEnvio(datos = {}) {
  const errores = {}

  if (!datos.cliente_id) {
    errores.cliente_id = 'Seleccione un cliente remitente.'
  }

  if (!datos.destino_id) {
    errores.destino_id = 'Seleccione un destino válido.'
  }

  if (!String(datos.destinatario_nombre ?? '').trim()) {
    errores.destinatario_nombre = 'El nombre del destinatario es obligatorio.'
  }

  if (!String(datos.destinatario_telefono ?? '').trim()) {
    errores.destinatario_telefono = 'El teléfono del destinatario es obligatorio.'
  } else if (!esTelefonoBolivianoValido(datos.destinatario_telefono)) {
    errores.destinatario_telefono = 'El teléfono del destinatario debe tener 8 dígitos de Bolivia e iniciar con 6 o 7.'
  }

  if (!String(datos.descripcion_paquete ?? '').trim()) {
    errores.descripcion_paquete = 'La descripción del paquete es obligatoria.'
  }

  const errorPeso = validarPesoKg(datos.peso_kg)
  if (errorPeso) {
    errores.peso_kg = errorPeso
  }

  if (!TIPOS_TARIFA.includes(String(datos.tipo_tarifa ?? ''))) {
    errores.tipo_tarifa = 'Seleccione un tipo de tarifa válido.'
  }

  if (!MEDIOS_PAGO.includes(String(datos.medio_pago ?? ''))) {
    errores.medio_pago = 'Seleccione un medio de pago válido.'
  }

  return errores
}

const MENSAJE_SIN_COMUNICACION_SERVIDOR =
  'Sin comunicación con el servidor del sistema. Verifique que el servicio esté activo e intente nuevamente.'

export function extraerErroresApi(error) {
  const respuesta = error?.response?.data
  const erroresCampos = {}

  if (respuesta?.errors && typeof respuesta.errors === 'object') {
    for (const [campo, mensajes] of Object.entries(respuesta.errors)) {
      erroresCampos[campo] = Array.isArray(mensajes) ? String(mensajes[0] ?? '') : String(mensajes ?? '')
    }
  }

  const esErrorRed = !error?.response || error?.code === 'ECONNABORTED' || Boolean(error?.esErrorRed)
  const mensajeGeneral =
    respuesta?.message ||
    (Object.keys(erroresCampos).length > 0
      ? 'Revise los campos resaltados e intente nuevamente.'
      : esErrorRed
        ? error?.esErrorRed && error?.message
          ? error.message
          : MENSAJE_SIN_COMUNICACION_SERVIDOR
        : 'No se pudo completar la operación. Intente nuevamente.')

  return {
    errores: erroresCampos,
    mensajeGeneral,
  }
}
