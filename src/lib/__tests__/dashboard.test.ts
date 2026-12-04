import { describe, it, expect } from 'vitest';
import { getOccupiedSlots } from '@/lib/dashboard';

describe('getOccupiedSlots', () => {
  it('devuelve un slot para una reserva de 60 minutos', () => {
    expect(getOccupiedSlots('10:00', '11:00')).toEqual(['10:00']);
  });

  it('devuelve dos slots para una reserva de 90 minutos', () => {
    expect(getOccupiedSlots('10:00', '11:30')).toEqual(['10:00', '11:00']);
  });

  it('devuelve dos slots para una reserva de 120 minutos', () => {
    expect(getOccupiedSlots('10:00', '12:00')).toEqual(['10:00', '11:00']);
  });

  it('devuelve un slot cuando el inicio no es el primero del día', () => {
    expect(getOccupiedSlots('11:00', '12:00')).toEqual(['11:00']);
  });

  it('admite 24:00 como límite final y excluye el slot de las 24:00', () => {
    expect(getOccupiedSlots('23:00', '24:00')).toEqual(['23:00']);
  });

  it('ocupa los slots previos a 24:00 en reservas largas', () => {
    expect(getOccupiedSlots('22:00', '24:00')).toEqual(['22:00', '23:00']);
  });

  it('rechaza inicios que no son una hora exacta', () => {
    expect(() => getOccupiedSlots('10:30', '11:30')).toThrow(
      'El horario de inicio debe ser una hora exacta (HH:00).'
    );
  });

  it('rechaza inicios con formato inválido', () => {
    expect(() => getOccupiedSlots('25:00', '26:00')).toThrow(
      'El horario de inicio debe ser una hora exacta (HH:00).'
    );
  });

  it('rechaza finales con formato inválido', () => {
    expect(() => getOccupiedSlots('10:00', '11:60')).toThrow(
      'El horario de fin tiene un formato inválido (HH:MM).'
    );
  });

  it('rechaza finales posteriores a 24:00', () => {
    expect(() => getOccupiedSlots('23:00', '25:00')).toThrow(
      'El horario de fin tiene un formato inválido (HH:MM).'
    );
  });

  it('solo admite 24:00 y no 24:30 como límite final', () => {
    expect(() => getOccupiedSlots('23:00', '24:30')).toThrow(
      'El horario de fin tiene un formato inválido (HH:MM).'
    );
  });

  it('rechaza intervalos vacíos', () => {
    expect(() => getOccupiedSlots('10:00', '10:00')).toThrow(
      'El horario de fin debe ser posterior al horario de inicio.'
    );
  });

  it('rechaza intervalos invertidos', () => {
    expect(() => getOccupiedSlots('12:00', '11:00')).toThrow(
      'El horario de fin debe ser posterior al horario de inicio.'
    );
  });
});
