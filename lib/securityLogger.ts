/*
 * Copyright (c) 2014-2026 Bjoern Kimminich & the OWASP Juice Shop contributors.
 * SPDX-License-Identifier: MIT
 */

import * as winston from 'winston'

// Custom levels for security logging
const securityLevels = {
  levels: {
    alert: 0,
    warn: 1,
    info: 2
  },
  colors: {
    alert: 'red',
    warn: 'yellow',
    info: 'blue'
  }
}

// Map to store failed login attempts (IP -> timestamp array) for real-time alert mock
const failedAttemptsMap: Map<string, number[]> = new Map()
const ALERT_THRESHOLD = 5
const TIME_WINDOW_MS = 5 * 60 * 1000 // 5 minutes

winston.addColors(securityLevels.colors)

const securityLogger = winston.createLogger({
  levels: securityLevels.levels,
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console({ level: process.env.NODE_ENV === 'test' ? 'alert' : 'info' })
  ]
})

export const logSecurityEvent = (level: 'alert' | 'warn' | 'info', event: string, details: any) => {
  securityLogger.log(level, event, { details })
}

export const logLoginSuccess = (email: string, ip: string) => {
  logSecurityEvent('info', 'Login Success', { email, ip })
  // Reset failed attempts on success
  failedAttemptsMap.delete(ip)
}

export const logLoginFailure = (email: string, ip: string) => {
  logSecurityEvent('warn', 'Login Failure', { email, ip })
  
  const now = Date.now()
  const attempts = failedAttemptsMap.get(ip) || []
  
  // Clean up old attempts outside the time window
  const recentAttempts = attempts.filter(timestamp => now - timestamp < TIME_WINDOW_MS)
  recentAttempts.push(now)
  
  failedAttemptsMap.set(ip, recentAttempts)
  
  // Alert Response Time < 5 min logic: trigger alert immediately if threshold crossed
  if (recentAttempts.length >= ALERT_THRESHOLD) {
    logSecurityEvent('alert', 'Brute Force Attack Detected', { 
      ip, 
      attempts: recentAttempts.length,
      timeWindow: '5 minutes'
    })
    // Reset to avoid spamming alerts on every subsequent failure, or just keep it
    // For this mock, let's clear it so it triggers once per batch
    failedAttemptsMap.set(ip, [])
  }
}

export default securityLogger
