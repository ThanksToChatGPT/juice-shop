/*
 * Copyright (c) 2014-2026 Bjoern Kimminich & the OWASP Juice Shop contributors.
 * SPDX-License-Identifier: MIT
 */

import chai from 'chai'
import sinon from 'sinon'
import securityLogger, { logLoginFailure, logLoginSuccess } from '../../lib/securityLogger'

const expect = chai.expect

describe('securityLogger', () => {
  let logSpy: sinon.SinonSpy

  beforeEach(() => {
    logSpy = sinon.spy(securityLogger, 'log')
  })

  afterEach(() => {
    logSpy.restore()
  })

  it('should log a successful login with info level', () => {
    logLoginSuccess('test@test.com', '127.0.0.1')
    expect(logSpy.calledOnce).to.be.true
    expect(logSpy.firstCall.args[0]).to.equal('info')
    expect(logSpy.firstCall.args[1]).to.equal('Login Success')
    expect(logSpy.firstCall.args[2].details).to.deep.equal({ email: 'test@test.com', ip: '127.0.0.1' })
  })

  it('should log a failed login with warn level', () => {
    logLoginFailure('hacker@test.com', '192.168.0.1')
    expect(logSpy.calledOnce).to.be.true
    expect(logSpy.firstCall.args[0]).to.equal('warn')
    expect(logSpy.firstCall.args[1]).to.equal('Login Failure')
    expect(logSpy.firstCall.args[2].details).to.deep.equal({ email: 'hacker@test.com', ip: '192.168.0.1' })
  })

  it('should trigger an alert on 5 failed login attempts from the same IP', () => {
    // 4 failed attempts
    for (let i = 0; i < 4; i++) {
      logLoginFailure('bruteforce@test.com', '10.0.0.1')
    }
    // Check it only logged the failures (warn)
    expect(logSpy.callCount).to.equal(4)
    for (let i = 0; i < 4; i++) {
      expect(logSpy.getCall(i).args[0]).to.equal('warn')
    }

    // 5th attempt triggers alert
    logLoginFailure('bruteforce@test.com', '10.0.0.1')
    
    // Total 6 calls: 5 warn logs + 1 alert log
    expect(logSpy.callCount).to.equal(6)
    
    const alertCall = logSpy.getCall(5)
    expect(alertCall.args[0]).to.equal('alert')
    expect(alertCall.args[1]).to.equal('Brute Force Attack Detected')
    expect(alertCall.args[2].details.ip).to.equal('10.0.0.1')
    expect(alertCall.args[2].details.attempts).to.equal(5)
  })
})
