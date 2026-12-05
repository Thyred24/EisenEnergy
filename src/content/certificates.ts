/**
 * Sertifikalar ve referanslar.
 * YALNIZCA şirketçe doğrulanmış ve yayın izni alınmış kayıtlar eklenmelidir.
 * Liste boş olduğu sürece /sertifikalar sayfası yayımlanmaz ve menüde görünmez.
 */
export interface Certificate { name: string; issuer: string; scope: string; validUntil?: string; documentUrl?: string }
export interface Reference { name: string; sector: string; summary: string; logoUrl?: string; approved: true }

export const certificates: Certificate[] = [];
export const references: Reference[] = [];

export const hasTrustContent = certificates.length > 0 || references.length > 0;
