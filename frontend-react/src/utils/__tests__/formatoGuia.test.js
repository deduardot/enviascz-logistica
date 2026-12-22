import { describe, expect, it } from 'vitest'
import {
  construirEnlaceWhatsapp,
  construirUrlRastreo,
  formatearMonedaBs,
} from '../formatoGuia'

describe('formatoGuia', () => {
  it('formatea montos numéricos en bolivianos con dos decimales y controla valores inválidos', () => {
    // Arrange
    const montos = [35, 52.5, '120.756', 'no-numerico']

    // Act
    const formateados = montos.map((monto) => formatearMonedaBs(monto))

    // Assert
    expect(formateados).toEqual(['Bs. 35.00', 'Bs. 52.50', 'Bs. 120.76', 'Bs. 0.00'])
  })

  it('normaliza el código de guía en mayúsculas sin espacios al construir la URL de rastreo', () => {
    // Arrange
    const codigoSinNormalizar = '  env-2026-0042  '
    const origenConBarra = 'https://enviascz.bo/'

    // Act
    const urlRastreo = construirUrlRastreo(codigoSinNormalizar, origenConBarra)

    // Assert
    expect(urlRastreo).toBe('https://enviascz.bo/rastrear?guia=ENV-2026-0042')
  })

  it('genera enlace wa.me/591 para destinatario incluyendo guía normalizada y URL de rastreo', () => {
    // Arrange
    const parametros = {
      telefono: '69876543',
      codigoGuia: '  env-2026-0042 ',
      rol: 'destinatario',
      nombre: 'Gabriela Quispe',
      destino: 'La Paz - Centro',
      estadoEtiqueta: 'En Tránsito',
      origin: 'https://enviascz.bo',
    }

    // Act
    const enlace = construirEnlaceWhatsapp(parametros)
    const textoDecodificado = enlace ? decodeURIComponent(enlace.split('?text=')[1]) : ''

    // Assert
    expect(enlace).toMatch(/^https:\/\/wa\.me\/59169876543\?text=/)
    expect(textoDecodificado).toContain('Hola Gabriela Quispe, tienes una encomienda en camino por EnviaSCZ')
    expect(textoDecodificado).toContain('ENV-2026-0042')
    expect(textoDecodificado).toContain('https://enviascz.bo/rastrear?guia=ENV-2026-0042')
  })

  it('genera enlace wa.me/591 para remitente incluyendo guía normalizada y URL de rastreo', () => {
    // Arrange
    const parametros = {
      telefono: '71234567',
      codigoGuia: 'env-2026-0099',
      rol: 'remitente',
      nombre: 'Importadora Norte',
      destino: 'Cochabamba - Cercado',
      estadoEtiqueta: 'Registrado',
      origin: 'https://enviascz.bo',
    }

    // Act
    const enlace = construirEnlaceWhatsapp(parametros)
    const textoDecodificado = enlace ? decodeURIComponent(enlace.split('?text=')[1]) : ''

    // Assert
    expect(enlace).toMatch(/^https:\/\/wa\.me\/59171234567\?text=/)
    expect(textoDecodificado).toContain('Hola Importadora Norte, tu encomienda en EnviaSCZ')
    expect(textoDecodificado).toContain('ENV-2026-0099')
    expect(textoDecodificado).toContain('https://enviascz.bo/rastrear?guia=ENV-2026-0099')
  })

  it('retorna null al construir enlace de WhatsApp con teléfono inválido o guía vacía', () => {
    // Arrange
    const casoTelefonoInvalido = { telefono: '51234567', codigoGuia: 'ENV-2026-0001' }
    const casoGuiaVacia = { telefono: '71234567', codigoGuia: '   ' }

    // Act
    const enlaceTelefonoInvalido = construirEnlaceWhatsapp(casoTelefonoInvalido)
    const enlaceGuiaVacia = construirEnlaceWhatsapp(casoGuiaVacia)

    // Assert
    expect(enlaceTelefonoInvalido).toBeNull()
    expect(enlaceGuiaVacia).toBeNull()
  })
})
