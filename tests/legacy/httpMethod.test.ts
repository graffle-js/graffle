import { expect, test, vitest } from 'vitest'
import { gql, GraphQLClient } from '../../src/entrypoints/main.js'
import type { RequestConfig } from '../../src/legacy/helpers/types.js'
import { CONTENT_TYPE_HEADER, statusCodes } from '../../src/lib/http.js'

test(`mutation forces a POST method even if input wants GET for query`, async () => {
  const fetch = vitest.fn().mockImplementation((_: string, requestConfig: RequestConfig) => {
    expect(requestConfig.method).toBe(`POST`)
    return new Response(JSON.stringify({ data: { a: { result: `ok` } } }), {
      headers: new Headers({ [CONTENT_TYPE_HEADER]: `application/json; charset=utf-8` }),
      status: statusCodes.success,
    })
  })
  const client = new GraphQLClient(`https://foobar`, { fetch, method: `GET` })
  const document = gql`
    mutation {
      a {
        result
      }
    }
  `
  await client.request(document)
  expect(fetch.mock.calls.length).toBe(1)
})

test(`GET queries preserve string and block string literals`, async () => {
  const document = `query {
    search(text: "C# tips, 2  spaces")
    block(text: """first,  second # third""")
  }`
  const fetch = vitest.fn().mockImplementation((url: string) => {
    expect(new URL(url).searchParams.get(`query`)).toBe(document)
    return new Response(JSON.stringify({ data: { search: [], block: [] } }), {
      headers: new Headers({ [CONTENT_TYPE_HEADER]: `application/json; charset=utf-8` }),
      status: statusCodes.success,
    })
  })
  const client = new GraphQLClient(`https://foobar`, { fetch, method: `GET` })
  await client.request(document)
  expect(fetch.mock.calls.length).toBe(1)
})

test(`batched GET queries preserve string literals`, async () => {
  const document = `query { search(text: "a,  b # c") }`
  const fetch = vitest.fn().mockImplementation((url: string) => {
    const payload: unknown = JSON.parse(new URL(url).searchParams.get(`query`)!)
    expect(payload).toEqual([expect.objectContaining({ query: document })])
    return new Response(JSON.stringify([{ data: { search: [] } }]), {
      headers: new Headers({ [CONTENT_TYPE_HEADER]: `application/json; charset=utf-8` }),
      status: statusCodes.success,
    })
  })
  const client = new GraphQLClient(`https://foobar`, { fetch, method: `GET` })
  await client.batchRequests([{ document }])
  expect(fetch.mock.calls.length).toBe(1)
})
