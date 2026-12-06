import 'dotenv/config'
import { app } from './app.ts'

const port = Number(process.env.PORT ?? 4000)
app.listen(port, () => console.log(`API on :${port} (DATA_SOURCE=${process.env.DATA_SOURCE || 'mock'})`))
