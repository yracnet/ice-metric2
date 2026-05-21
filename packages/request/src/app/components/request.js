export const host = 'http://localhost:8080'
export const options = [
    // {
    //     name: 'POST generate-file',
    //     cb: async () => fetch(`${host}/api/v1/file-generator/generate-file`, {
    //         "headers": {
    //             "Content-Type": "application/json",
    //             "Authorization": "Bearer",
    //         },
    //         "body": "{\"id\":\"cvsPyLZzlWrGyV7w9O25\",\"type\":\"doc\",\"sections\":[\"YCBAb4nMXYrQ78ls8tvC\",\"8nJqwdlms25rV8hLy5qt\",\"9Qzkddb0bEi9MPTRMIa6\",\"Q3ghc1TsC8dJZGB6jBQ6\",\"SJCvzAPGBV7RAY7fZx1m\",\"xpmqDHax1TsWij2sGzZ9\",\"0YKmnqAArvMYOpcsRg9w\",\"76yi4TwAMiMYoIpGRDYC\",\"hVJ5k34XQ20hRPHLu5zt\",\"UHyaZsXwLlZ2NHMzlWhC\"],\"planVersionId\":\"h7CXaVPy7AowoJ5eJKQx\",\"username\":\"dev@fake.local\"}",
    //         "method": "POST",
    //         "cache": "no-store"
    //     })
    // },
    {
        name: 'Servicio A',
        cb: async () => fetch(`${host}/api/v1/file-generator/generate-file2`, {
            "headers": {
                "Content-Type": "application/json",
                "Authorization": "Bearer",
            },
            "body": "{\"id\":\"cvsPyLZzlWrGyV7w9O25\",\"type\":\"doc\",\"sections\":[\"YCBAb4nMXYrQ78ls8tvC\",\"8nJqwdlms25rV8hLy5qt\",\"9Qzkddb0bEi9MPTRMIa6\",\"Q3ghc1TsC8dJZGB6jBQ6\",\"SJCvzAPGBV7RAY7fZx1m\",\"xpmqDHax1TsWij2sGzZ9\",\"0YKmnqAArvMYOpcsRg9w\",\"76yi4TwAMiMYoIpGRDYC\",\"hVJ5k34XQ20hRPHLu5zt\",\"UHyaZsXwLlZ2NHMzlWhC\"],\"planVersionId\":\"h7CXaVPy7AowoJ5eJKQx\",\"username\":\"dev@fake.local\"}",
            "method": "POST",
            "cache": "no-store"
        })
    },
    {
        name: 'Servicio B',
        cb: async () => fetch(`${host}/api/v1/file-generator/info`, {
            "headers": {
                "Content-Type": "application/json",
                "Authorization": "Bearer",
            },
            "body": "{}",
            "method": "POST",
            "cache": "no-store",
        })
    },
    {
        name: 'Servicio C',
        cb: async () => fetch(`${host}/api/v1/orchestrator/get-plan-status?plan_id=cvsPyLZzlWrGyV7w9O25&plan_version_id=h7CXaVPy7AowoJ5eJKQx`, {
            "headers": {
                "Accept": "application/json, text/plain, */*",
                "Authorization": "Bearer",
            },
            "method": "GET",
            "cache": "no-store"
        })
    },
    {
        name: 'Servicio D',
        cb: async () => fetch(`${host}/api/v1/orchestrator/get-plan-version?plan_id=cvsPyLZzlWrGyV7w9O25&plan_version_id=h7CXaVPy7AowoJ5eJKQx`, {
            "headers": {
                "Accept": "application/json, text/plain, */*",
                "Authorization": "Bearer",
            },
            "method": "GET",
            "cache": "no-store"
        })
    },
    {
        name: 'Servicio E',
        cb: async () => fetch(`${host}/api/v1/orchestrator/get-plan-versions?search=hpe`, {
            "headers": {
                "Accept": "application/json, text/plain, */*",
                "Authorization": "Bearer",
            },
            "method": "GET",
            "cache": "no-store"
        })
    },
    {
        name: 'Servicio F',
        cb: async () => await fetch(`${host}/api/v1/orchestrator/get-plans`, {
            "headers": {
                "Accept": "application/json, text/plain, */*",
                "Authorization": "Bearer",
            },
            "method": "GET",
            "cache": "no-store",
        })
    },
    {
        name: 'Servicio G',
        cb: async () => fetch(`${host}/api/v1/orchestrator/get-prompts`, {
            "headers": {
                "Content-Type": "application/json",
                "Authorization": "Bearer",
            },
            "body": "{\"type\":[\"DEFAULT\",\"OPTIONAL\"]}",
            "method": "POST",
            "cache": "no-store",
        })
    },
].map((it, ix) => ({ ...it, id: ix + 1 }))

export const pullRequest1 = [
    { name: 'Servicio B', delay: 0 },
    { name: 'Servicio B', delay: 30 },
    { name: 'Servicio B', delay: 60 },
    { name: 'Servicio A', delay: 100 },
]

export const pullRequest2 = [
    { name: 'Servicio A', delay: 0 },
    { name: 'Servicio B', delay: 50 },
    { name: 'Servicio B', delay: 251 },
    { name: 'Servicio B', delay: 500 },
    { name: 'Servicio B', delay: 700 },
    { name: 'Servicio B', delay: 1000 },
    { name: 'Servicio B', delay: 1300 },
]

// Figura 52 - Escenario 1 - Bloqueo Evento Loop
export const pullRequestE1 = [
    { name: 'Servicio A', delay: 0 },
    { name: 'Servicio B', delay: 848 },
    { name: 'Servicio A', delay: 1491 },
    { name: 'Servicio B', delay: 1502 },
    { name: 'Servicio B', delay: 1902 },
    { name: 'Servicio B', delay: 2654 },
    { name: 'Servicio A', delay: 3244 },
    { name: 'Servicio B', delay: 3621 },
    { name: 'Servicio B', delay: 4057 },
]
// Figura 53 - Escenario 2 - Bloqueo Evento Loop
export const pullRequest = [
    { name: 'Servicio B', delay: 0 },
    { name: 'Servicio B', delay: 100 },
    { name: 'Servicio A', delay: 150 },
    { name: 'Servicio B', delay: 200 },
    { name: 'Servicio B', delay: 250 },
    { name: 'Servicio B', delay: 551 },
    { name: 'Servicio B', delay: 751 },
    { name: 'Servicio B', delay: 1040 },
    { name: 'Servicio B', delay: 1207 },
    { name: 'Servicio B', delay: 1404 },
    { name: 'Servicio B', delay: 1630 },
    { name: 'Servicio B', delay: 1802 },
    { name: 'Servicio B', delay: 2000 },
]
// Figura 66/54 esecenario 3
export const pullRequest3x = [
    { name: 'Servicio B', delay: 0 },
    { name: 'Servicio A', delay: 100 },
    { name: 'Servicio C', delay: 150 },
    { name: 'Servicio D', delay: 210 },
    { name: 'Servicio E', delay: 220 },
    { name: 'Servicio F', delay: 230 },
    { name: 'Servicio G', delay: 240 },
    { name: 'Servicio B', delay: 1040 },
    { name: 'Servicio C', delay: 1207 },
    { name: 'Servicio D', delay: 1404 },
    { name: 'Servicio E', delay: 1630 },
    { name: 'Servicio F', delay: 1802 },
    { name: 'Servicio G', delay: 2000 },
]