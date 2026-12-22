import { describe, expect, it } from 'vitest'
import {
  esTelefonoBolivianoValido,
  validarCliente,
  validarEnvio,
  validarPesoKg,
} from '../validacionesEnvio'

describe('validacionesEnvio', () => {
  it('acepta teléfonos bolivianos válidos de 8 dígitos iniciando en 6 o 7', () => {
    // Arrange
    const telefonosValidos = ['71234567', '69876543']

    // Act
    const resultados = telefonosValidos.map((telefono) => esTelefonoBolivianoValido(telefono))

    // Assert
    expect(resultados).toEqual([true, true])
  })

  it('rechaza teléfonos inválidos por prefijo, longitud o caracteres alfabéticos', () => {
    // Arrange
    const telefonosInvalidos = ['51234567', '7123456', '71234abc', 'abcdefgh']

    // Act
    const resultados = telefonosInvalidos.map((telefono) => esTelefonoBolivianoValido(telefono))

    // Assert
    expect(resultados).toEqual([false, false, false, false])
  })

  it('rechaza pesos fuera del rango operativo permitido (0, -2 y 600 kg)', () => {
    // Arrange
    const pesosFueraDeRango = [0, -2, 600]

    // Act
    const errores = pesosFueraDeRango.map((peso) => validarPesoKg(peso))

    // Assert
    expect(errores[0]).toBe('El peso mínimo permitido es de 0.1 kg.')
    expect(errores[1]).toBe('El peso mínimo permitido es de 0.1 kg.')
    expect(errores[2]).toBe('El peso máximo permitido es de 500 kg.')
  })

  it('acepta pesos dentro del rango válido de 0.1 a 500 kg', () => {
    // Arrange
    const pesosValidos = [0.1, 2.5, 500]

    // Act
    const errores = pesosValidos.map((peso) => validarPesoKg(peso))

    // Assert
    expect(errores).toEqual([null, null, null])
  })

  it('reporta errores cuando los campos obligatorios del envío están vacíos', () => {
    // Arrange
    const envioVacio = {
      cliente_id: '',
      destino_id: '',
      destinatario_nombre: '   ',
      destinatario_telefono: '',
      descripcion_paquete: '',
      peso_kg: '',
      tipo_tarifa: '',
      medio_pago: '',
    }

    // Act
    const errores = validarEnvio(envioVacio)

    // Assert
    expect(Object.keys(errores)).toEqual([
      'cliente_id',
      'destino_id',
      'destinatario_nombre',
      'destinatario_telefono',
      'descripcion_paquete',
      'peso_kg',
      'tipo_tarifa',
      'medio_pago',
    ])
  })

  it('reporta errores en cliente cuando faltan campos obligatorios o el teléfono es inválido', () => {
    // Arrange
    const clienteInvalido = {
      tipo_cliente: '',
      nombre_razon_social: '',
      documento_ci_nit: '',
      telefono: '51234567',
      departamento: '',
      direccion_referencia: '',
    }

    // Act
    const errores = validarCliente(clienteInvalido)

    // Assert
    expect(errores.tipo_cliente).toBeTruthy()
    expect(errores.nombre_razon_social).toBeTruthy()
    expect(errores.documento_ci_nit).toBeTruthy()
    expect(errores.telefono).toBe('El teléfono debe tener exactamente 8 dígitos de Bolivia e iniciar con 6 o 7.')
    expect(errores.departamento).toBeTruthy()
    expect(errores.direccion_referencia).toBeTruthy()
  })

  it('valida sin errores un envío completo con teléfono boliviano y peso válidos', () => {
    // Arrange
    const envioValido = {
      cliente_id: 1,
      destino_id: 2,
      destinatario_nombre: 'Lucía Vargas',
      destinatario_telefono: '69876543',
      descripcion_paquete: 'Caja de repuestos',
      peso_kg: 3.5,
      tipo_tarifa: 'express',
      medio_pago: 'qr_banco',
    }

    // Act
    const errores = validarEnvio(envioValido)

    // Assert
    expect(errores).toEqual({})
  })
})
