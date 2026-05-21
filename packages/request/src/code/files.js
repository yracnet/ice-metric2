export const files = [
    {
        name: "Directorio Base",
        type: "ruby",
        typeLabel: 'bash',
        content: `
/dir-base/user/GET.js
/dir-base/user/POST.js
/dir-base/user/[id]/GET.js
/dir-base/user/[id]/PUT.js
/dir-base/user/[id]/DELETE.js
/dir-base/rol/GET.js
/dir-base/rol/[id]/GET.js
/dir-base/rol/[id]/[action]/POST.js
`,
    },
    {
        name: "Mapeo Semantico",
        type: "varray",
        items: [
            {
                name: "Directorio Base",
                type: "ruby",
                typeLabel: 'bash',
                content: `
/dir-base/AUTH.js                       // AUTH   prioridad =  10
/dir-base/user/LOGGER.js                // LOGGER prioridad =  11
/dir-base/user/POST.js                  // POST   prioridad =  20
/dir-base/user/[id]/DELETE.js           // DELETE prioridad =  50
/dir-base/rol/LOGGER.js                 // LOGGER prioridad = 100
/dir-base/rol/[id]/[action]/ACTION.js   // ACTION prioridad =  21
/dir-base/rol/ERROR.js                  // ERROR  prioridad = 100
/dir-base/ERROR.js                      // ERROR  prioridad = 100
`,
            },
            {
                name: "Rutas Registradas - Express",
                type: "js",
                content: `
app = Router();
app.use   ("/api/",                 import "/dir-base/AUTH.js");
app.use   ("/api/user",             import "/dir-base/user/LOGGER.js");
app.post  ("/api/user",             import "/dir-base/user/POST.js");
app.delete("/api/user/:id",         import "/dir-base/user/[id]/DELETE.js");
app.use   ("/api/rol",              import "/dir-base/rol/LOGGER.js");
app.post  ("/api/rol/:id/:action",  import "/dir-base/rol/[id]/[action]/ACTION.js");
app.use   ("/api/rol",              import "/dir-base/rol/ERROR.js");
app.use   ("/api/",                 import "/dir-base/ERROR.js");
`,
            },
        ],
    },
    {
        name: "Capas por servicio",
        type: "ruby",
        typeLabel: 'bash',
        content: `
/dir-base/AUTH.js
/dir-base/AUTH.server.js

/dir-base/user/GET.js
/dir-base/user/GET.query-validation.js
/dir-base/user/GET.query.js

/dir-base/user/POST.js
/dir-base/user/POST.yml
/dir-base/user/POST.schema-validation.js
/dir-base/user/POST.handler.js

/dir-base/user/[id]/DELETE.js
/dir-base/user/[id]/DELETE.validation.js
/dir-base/user/[id]/DELETE.handler.js

/dir-base/rol/[id]/[action]/ACTION.js
/dir-base/rol/[id]/[action]/ACTION.create.js
/dir-base/rol/[id]/[action]/ACTION.update.js
`,
    },
    {
        name: "Task o queue",
        type: "ruby",
        typeLabel: 'bash',
        content: `

/dir-base/rol/[id]/[action]/POST.js
/dir-base/rol/[id]/[action]/POST_TASK.migrar.js
/dir-base/rol/[id]/[action]/POST_QUEUE.payment.js
`,
    },
    {
        name: "Ascenso Vertical",
        type: "varray",
        items: [
            {
                name: "Estructura Actual",
                type: "ruby",
                typeLabel: 'bash',
                content: `
/dir-base/accionista/activos/GET.ts
/dir-base/accionista/activos/GET.query.ts
/dir-base/dividendo/pagar/POST.ts           # Se adiciona la funcion pagar dividendo
`,
            },
            {
                name: "Estructura Propuesta",
                type: "ruby",
                typeLabel: 'bash',
                content: `
/dir-base/accionista/COM.query-acionistas.ts
/dir-base/accionista/activos/GET.ts
/dir-base/dividendo/pagar/POST.ts           # Reutilza el query de accionias vigenentes
/dir-base/dividendo/pagar/POST.payment.ts
`,
            },
        ],
    },
    {
        name: "Ascenso Horizontal",
        type: "varray",
        items: [
            {
                name: "Estructura Actual",
                type: "ruby",
                typeLabel: 'bash',
                content: `
/dir-base/accionista/POST.ts
/dir-base/accionista/POST.validate.ts
/dir-base/accionista/POST.handler.ts
/dir-base/accionista/PATCH.ts          # Se solicito la edicion de un campo
`,
            },
            {
                name: "Estructura Propuesta",
                type: "ruby",
                typeLabel: 'bash',
                content: `
/dir-base/accionista/COM.validate.ts # Funcion compartida
/dir-base/accionista/POST.ts
/dir-base/accionista/POST.handler.ts
/dir-base/accionista/PATCH.ts          
/dir-base/accionista/PATH.handler.ts
`,
            },
        ],
    },
    {
        name: "Modularizacion",
        type: "ruby",
        typeLabel: 'bash',
        content: `
# Acceso publico
/api-site/LOGGER.ts                 
/api-site/page/GET.ts               
/api-site/comment/GET.ts
/api-site/ERROR.ts                    # Registra errores de los servcios publicos

/api-member/AUTH.ts                   # Controla acceso a miembros
/api-member/profile/GET.ts            # Retorna el perfil
/api-member/page/GET.ts               # Puede Listar sus paginas
/api-member/page/[id]/POST.ts         # Puede Crear paginas
/api-member/page/[id]/PUT.ts          # Puede editarlas
/api-member/ERROR.ts                  # Registra errores solo para los members

/api-admin/AUTH.ts                     # Controla acceso solo a admin
/api-admin/user/CRUD.ts                # CRUD completo sobre usuarios
/api-admin/rol/CRUD.ts                 # CRUD completo sobre roles
/api-admin/page/CRUD.ts                # CRUD completo sobre paginas
`,
    },
    {
        name: "Modularizacion",
        type: "ruby",
        typeLabel: 'bash',
        content: `
# Acceso publico
/api-site/LOGGER.ts                 
/api-site/page/GET.ts               
/api-site/comment/GET.ts
/api-site/ERROR.ts                    # Registra errores de los servcios publicos

/api-member/AUTH.ts                   # Controla acceso a miembros
/api-member/profile/GET.ts            # Retorna el perfil
/api-member/page/GET.ts               # Puede Listar sus paginas
/api-member/page/[id]/POST.ts         # Puede Crear paginas
/api-member/page/[id]/PUT.ts          # Puede editarlas
/api-member/ERROR.ts                  # Registra errores solo para los members

/api-admin/AUTH.ts                     # Controla acceso solo a admin
/api-admin/user/CRUD.ts                # CRUD completo sobre usuarios
/api-admin/rol/CRUD.ts                 # CRUD completo sobre roles
/api-admin/page/CRUD.ts                # CRUD completo sobre paginas
`,
    },
    {
        name: "Model y Repository",
        type: "ruby",
        typeLabel: 'bash',
        content: `

/api-site/page/GET.ts               
/api-member/profile/GET.ts
/api-member/page/GET.ts
/api-admin/AUTH.ts
/api-admin/user/CRUD.ts
/api-admin/rol/CRUD.ts
/api-admin/page/CRUD.ts
# Repository como capa global
/repository/UserRepository.ts
/repository/RolRepository.ts
/repository/PageRepository.ts
# Modelcomo capa global
/model/UserEntity.ts
/model/RolEntity.ts
/model/PageEntity.ts
`,
    },
];