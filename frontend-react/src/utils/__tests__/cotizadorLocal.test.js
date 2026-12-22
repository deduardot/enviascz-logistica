import { describe, expect, it } from 'vitest'
import { calcularFleteLocal, calcularRecargoPeso } from '../cotizadorLocal'

describe('cotizadorLocal', () => {
  it('calcula recargo de peso igual a cero cuando el paquete no supera 1 kg', () => {
    // Arrange
    const pesosSinRecargo = [0.5, 1]

    // Act
    const recargos = pesosSinRecargo.map((peso) => calcularRecargoPeso(peso))

    // Assert
    expect(recargos).toEqual([0, 0])
  })

  it('calcula exactamente al centavo las 4 modalidades con peso superior a 1 kg coincidiendo con el backend', () => {
    // Arrange
    const tarifaBase = 25.0
    const pesoKg = 3.5 // 2.5 kg adicionales * Bs. 4.00 = Bs. 10.00 -> subtotal Bs. 35.00

    // Act
    const estandar = calcularFleteLocal(tarifaBase, pesoKg, 'estandar')
    const express = calcularFleteLocal(tarifaBase, pesoKg, 'express')
    const fragil = calcularFleteLocal(tarifaBase, pesoKg, 'fragil')
    const contraentrega = calcularFleteLocal(tarifaBase, pesoKg, 'contraentrega')

    // Assert
    expect(estandar).toBe(35.0)
    expect(express).toBe(52.5)
    expect(fragil).toBe(50.0)
    expect(contraentrega).toBe(38.5)
  })

  it('mantiene precisión exacta al centavo en las 4 modalidades con tarifas y pesos decimales', () => {
    // Arrange
    const tarifaBase = 33.35
    const pesoKg = 2.25 // 1.25 kg extra * Bs. 4.00 = Bs. 5.00 -> subtotal Bs. 38.35

    // Act
    const estandar = calcularFleteLocal(tarifaBase, pesoKg, 'estandar')
    const express = calcularFleteLocal(tarifaBase, pesoKg, 'express')
    const fragil = calcularFleteLocal(tarifaBase, pesoKg, 'fragil')
    const contraentrega = calcularFleteLocal(tarifaBase, pesoKg, 'contraentrega')

    // Assert
    expect(estandar).toBe(38.35)
    expect(express).toBe(57.53)
    expect(fragil).toBe(53.35)
    expect(contraentrega).toBe(42.19)
  })

  it('retorna null ante modalidad inexistente o parámetros fuera de rango', () => {
    // Arrange
    const tarifaBase = 30.0

    // Act
    const tarifaInexistente = calcularFleteLocal(tarifaBase, 2.0, 'aerea_vip')
    const pesoCero = calcularFleteLocal(tarifaBase, 0, 'estandar')
    const pesoExcedido = calcularFleteLocal(tarifaBase, 600, 'express')

    // Assert
    expect(tarifaInexistente).toBeNull()
    expect(pesoCero).toBeNull()
    expect(pesoExcedido).toBeNull()
  })
})
