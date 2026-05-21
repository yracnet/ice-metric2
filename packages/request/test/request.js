
const s01 = await fetch("http://localhost:8080/api/v1/file-generator/generate-file", {
    "headers": {
        "Content-Type": "application/json",
        "Authorization": "Bearer"
    },
    "body": "{\"id\":\"cvsPyLZzlWrGyV7w9O25\",\"type\":\"doc\",\"sections\":[\"YCBAb4nMXYrQ78ls8tvC\",\"8nJqwdlms25rV8hLy5qt\",\"9Qzkddb0bEi9MPTRMIa6\",\"Q3ghc1TsC8dJZGB6jBQ6\",\"SJCvzAPGBV7RAY7fZx1m\",\"xpmqDHax1TsWij2sGzZ9\",\"0YKmnqAArvMYOpcsRg9w\",\"76yi4TwAMiMYoIpGRDYC\",\"hVJ5k34XQ20hRPHLu5zt\",\"UHyaZsXwLlZ2NHMzlWhC\"],\"planVersionId\":\"h7CXaVPy7AowoJ5eJKQx\",\"username\":\"dev@fake.local\"}",
    "method": "POST"
});


const s02 = await fetch("http://localhost:8080/api/v1/orchestrator/get-plan-status?plan_id=cvsPyLZzlWrGyV7w9O25&plan_version_id=h7CXaVPy7AowoJ5eJKQx", {
    "headers": {
        "Accept": "application/json, text/plain, */*",
        "Authorization": "Bearer"
    },
    "method": "GET"
});
const s03 = await fetch("http://localhost:8080/api/v1/orchestrator/get-plan-version?plan_id=cvsPyLZzlWrGyV7w9O25&plan_version_id=h7CXaVPy7AowoJ5eJKQx", {
    "headers": {
        "Accept": "application/json, text/plain, */*",
        "Authorization": "Bearer"
    },
    "method": "GET"
});
const s04 = await fetch("http://localhost:8080/api/v1/orchestrator/get-plan-versions?search=hpe", {
    "headers": {
        "Accept": "application/json, text/plain, */*",
        "Authorization": "Bearer"
    },
    "method": "GET"
});
const s05 = 0;
const s06 = 0;
const s07 = 0;
const s08 = 0;
const s09 = 0;