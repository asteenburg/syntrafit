module.exports=[10747,a=>{"use strict";var b=a.i(87924),c=a.i(72131),d=a.i(38246),e=a.i(69240),f=a.i(19107),g=a.i(99371),h=a.i(75160),i=a.i(21327);a.s(["default",0,function(){let[a,j]=(0,c.useState)([]),[k,l]=(0,c.useState)(!0),[m,n]=(0,c.useState)("");return(0,c.useEffect)(()=>{!async function(){l(!0),n("");let a=(0,e.f)();try{let{data:{user:b},error:c}=await a.auth.getUser();if(c)throw c;if(!b)throw Error("User not authenticated.");let{data:d,error:e}=await a.from("workouts").select(`
            id,
            name,
            status,
            source,
            workout_type,
            started_at,
            completed_at,
            duration_seconds,
            created_at,
            workout_exercises (
              id,
              workout_sets (
                id,
                is_completed
              )
            )
          `).eq("user_id",b.id).eq("status","completed").order("completed_at",{ascending:!1});if(e)throw e;j(d??[])}catch(b){let a=b&&"object"==typeof b&&"message"in b?String(b.message):"Unable to load workout history.";n(a)}finally{l(!1)}}()},[]),(0,b.jsx)("div",{className:"min-h-screen bg-[#070807] px-4 py-8 text-white sm:px-6 lg:px-8",children:(0,b.jsxs)("div",{className:"mx-auto max-w-6xl space-y-8",children:[(0,b.jsxs)("div",{className:"flex items-center gap-3",children:[(0,b.jsx)(d.default,{href:"/workouts",className:"flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-white/70 transition hover:bg-white/[0.08] hover:text-white",children:(0,b.jsx)(f.f,{size:18})}),(0,b.jsxs)("div",{children:[(0,b.jsx)("h1",{className:"text-2xl font-bold tracking-tight sm:text-3xl",children:"Workout History"}),(0,b.jsx)("p",{className:"mt-1 text-sm text-white/45",children:"Your training activity at a glance."})]})]}),k&&(0,b.jsxs)("div",{className:"flex items-center justify-center gap-3 py-16 text-white/50",children:[(0,b.jsx)(h.f,{className:"animate-spin",size:20}),(0,b.jsx)("span",{children:"Loading workout history..."})]}),m&&(0,b.jsxs)("div",{className:"flex items-center gap-3 rounded-2xl border border-red-500/20 bg-red-500/5 p-5 text-red-300",children:[(0,b.jsx)(i.f,{size:20}),(0,b.jsx)("span",{children:m})]}),!k&&!m&&0===a.length&&(0,b.jsx)("div",{className:"relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-[#161814] to-[#0E0F0D] p-5 shadow-[0_12px_28px_-14px_rgba(0,0,0,0.9)] transition duration-200 sm:p-6",children:(0,b.jsxs)("div",{className:"py-12 text-center",children:[(0,b.jsx)(g.f,{className:"mx-auto mb-4 text-white/30",size:32}),(0,b.jsx)("h2",{className:"text-lg font-semibold",children:"No completed workouts yet"}),(0,b.jsx)("p",{className:"mt-2 text-sm text-white/45",children:"Your completed workouts will appear here."})]})})]})})}])}];

//# sourceMappingURL=app_workout-history_page_tsx_1ekj05y6c8_js._.js.map