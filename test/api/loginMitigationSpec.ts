/*
 * Copyright (c) 2014-2026 Bjoern Kimminich & the OWASP Juice Shop contributors.
 * SPDX-License-Identifier: MIT
 */

import * as frisby from 'frisby'

const API_URL = 'http://localhost:3000/api'
const REST_URL = 'http://localhost:3000/rest'

const jsonHeader = { 'content-type': 'application/json' }

describe('Authentication Mitigations', () => {


  it('Rate Limiting blocks brute force attacks (after 5 attempts)', async () => {
    const loginAttempt = () => {
      return frisby.post(REST_URL + '/user/login', {
        headers: jsonHeader,
        body: {
          email: 'admin@juice-sh.op',
          password: 'wrongpassword'
        }
      })
    }

    // Make 5 failed attempts (which reach the limit)
    for (let i = 0; i < 5; i++) {
      await (loginAttempt().expect('status', 401) as any)
    }

    // The 6th attempt should be blocked by rate limit
    await (loginAttempt().expect('status', 429) as any) // Rate limit typically returns 429 Too Many Requests
  })
})
