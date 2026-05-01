import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import dayjs = require('dayjs');
import { InjectKnex, Knex } from 'nestjs-knex';

@Injectable()
export class AppService {
  private readonly logger = new Logger(AppService.name);

  constructor(
    private readonly httpService: HttpService,
    @InjectKnex('hosxp') private readonly knex: Knex,

     @InjectKnex('hygge') private readonly knexHygge: Knex,
  ) {}
  getHello(): string {
    return 'Hello World!';
  }

  @Cron('0 35 7 * * *')
  async handleCron() {
    this.logger.debug('Called when the second is 45');
    const date = dayjs().subtract(1, 'day').format('YYYY-MM-DD');
    const result: any = await this.knexHygge.raw(`
          SELECT
      vh_appointment.id,
      vh_appointment.hygge_que_id,
      vh_appointment.hn,
      vh_appointment.cid,
      vh_appointment.ptfullname,
      hygge_que.prefix,
      LPAD( hygge_que.qid, 3, "0" ) AS queid,
      vh_appointment.appointment_date AS appdate,
      ddep.depcode,
      hygge_hospital.hospcode,
      hygge_hospital.NAME AS hospname,
    IF
      ( ddep.depcode = "02483", "คลินิกจักษุ", hygge_que_department.department_name ) AS department_name,
      vh_appointment.contactpoint,
      CONCAT( doctor.pname, doctor.fname, " ", doctor.lname ) AS doctorname,-- ส่วนของการจัดการเวลาแสดงผลตามเงื่อนไขที่คุณต้องการ
    CASE
        
        WHEN vh_appointment.ddep_duration_id = 0 THEN-- กรณีเป็น 0 ให้ดึงเวลาเริ่มที่คำนวณได้มาใส่ข้อความ
        CONCAT(
          "กรุณามาก่อนเวลา ",
          (
          SELECT
            TIME_FORMAT( DATE_SUB( MAX( d.duration_end ), INTERVAL 59 MINUTE ), '%H:%i' ) 
          FROM
            duration d
            JOIN ddep_duration dd ON dd.duration_id = d.duration_id 
          WHERE
            dd.ddep_day_id = vh_appointment.ddep_day_id 
            AND dd.active = 1 
          )) ELSE -- กรณีปกติ ให้แสดง ช่วงเวลาเริ่ม - เวลาจบ
        CONCAT(
          TIME_FORMAT( duration.duration_start, '%H:%i' ),
          " - ",
        TIME_FORMAT( duration.duration_end, '%H:%i' )) 
      END AS appointment_time_text,-- (เก็บ Column เดิมไว้เผื่อใช้คำนวณต่อ)
    CASE
        
        WHEN vh_appointment.ddep_duration_id = 0 THEN
        (
        SELECT
          TIME_FORMAT( DATE_SUB( MAX( d.duration_end ), INTERVAL 29 MINUTE ), '%H:%i' ) 
        FROM
          duration d
          JOIN ddep_duration dd ON dd.duration_id = d.duration_id 
        WHERE
          dd.ddep_day_id = vh_appointment.ddep_day_id 
          AND dd.active = 1 
        ) ELSE TIME_FORMAT( duration.duration_start, '%H:%i' ) 
      END AS duration_start,
    CASE
        
        WHEN vh_appointment.ddep_duration_id = 0 THEN
        NULL ELSE TIME_FORMAT( duration.duration_end, '%H:%i' ) 
      END AS duration_end 
    FROM
      vh_appointment
      INNER JOIN ddep ON ddep.ddep_id = vh_appointment.ddep_id
      INNER JOIN doctor ON doctor.doctor_id = ddep.doctor_id
      INNER JOIN hygge_que_department ON hygge_que_department.department_id = ddep.depcode
      INNER JOIN hygge_que ON hygge_que.id = vh_appointment.hygge_que_id
      INNER JOIN hygge_hospital ON hygge_hospital.hospcode = hygge_que_department.hospcodde
      LEFT JOIN ddep_duration ON ddep_duration.ddep_duration_id = vh_appointment.ddep_duration_id
      LEFT JOIN duration ON duration.duration_id = ddep_duration.duration_id 
    WHERE
      DATE ( vh_appointment.appointment_date ) = CURDATE() + INTERVAL 1 DAY 
      AND vh_appointment.hospcode = '10677'
          `);
    console.log(result[0]);
    console.log(result[0].length);
    function delay(ms) {
      return new Promise((resolve) => setTimeout(resolve, ms));
    }

    for (let index = 0; index < result[0].length; index++) {
      const body = {
        cid: [result[0][index].cid],
        messages: [
          {
            type: 'flex',
            altText: 'คุณมีการนัดหมายที่โรงพยาบาลราชบุรี',
            contents: {
              type: 'bubble',
              size: 'mega',
              header: {
                type: 'box',
                layout: 'horizontal',
                backgroundColor: '#016835',
                paddingAll: '16px',
                contents: [
                  {
                    type: 'box',
                    layout: 'vertical',
                    contents: [
                      {
                        type: 'text',
                        text: 'แจ้งเตือนนัดหมาย',
                        size: 'lg',
                        color: '#FFFFFF',
                      },
                      {
                        type: 'text',
                        text: 'โรงพยาบาลราชบุรี',
                        size: 'lg',
                        color: '#FFFFFF',
                      },
                    ],
                    position: 'relative',
                    justifyContent: 'flex-start',
                    alignItems: 'flex-start',
                    flex: 5,
                  },
                  {
                    type: 'box',
                    layout: 'vertical',
                    contents: [
                      {
                        type: 'image',
                        url: 'https://upload.wikimedia.org/wikipedia/commons/f/f9/%E0%B8%95%E0%B8%A3%E0%B8%B2%E0%B8%81%E0%B8%A3%E0%B8%B0%E0%B8%97%E0%B8%A3%E0%B8%A7%E0%B8%87%E0%B8%AA%E0%B8%B2%E0%B8%98%E0%B8%B2%E0%B8%A3%E0%B8%93%E0%B8%AA%E0%B8%B8%E0%B8%82%E0%B9%83%E0%B8%AB%E0%B8%A1%E0%B9%88.png',
                        size: 'xs',
                        offsetEnd: '0px',
                        position: 'relative',
                        margin: '0px',
                        align: 'end',
                      },
                    ],
                    position: 'relative',
                    alignItems: 'flex-end',
                    justifyContent: 'flex-end',
                    flex: 2,
                  },
                ],
              },
              body: {
                type: 'box',
                layout: 'vertical',
                paddingAll: '16px',
                spacing: 'md',
                contents: [
                  {
                    type: 'box',
                    layout: 'vertical',
                    backgroundColor: '#D4F0DB',
                    cornerRadius: '12px',
                    paddingAll: '12px',
                    contents: [
                      {
                        type: 'text',
                        text: 'ข้อมูลผู้รับบริการ',
                        weight: 'bold',
                        size: 'md',
                        color: '#333333',
                      },
                      {
                        type: 'box',
                        layout: 'baseline',
                        margin: 'md',
                        contents: [
                          {
                            type: 'text',
                            text: 'ชื่อ',
                            size: 'md',
                            color: '#333333',
                            flex: 2,
                          },
                          {
                            type: 'text',
                            text: result[0][index].ptfullname,
                            size: 'md',
                            color: '#333333',
                            flex: 5,
                            wrap: false,
                          },
                        ],
                      },
                      {
                        type: 'box',
                        layout: 'baseline',
                        margin: 'sm',
                        contents: [
                          {
                            type: 'text',
                            text: 'HN',
                            size: 'md',
                            color: '#333333',
                            flex: 2,
                          },
                          {
                            type: 'text',
                            text: result[0][index].hn,
                            size: 'md',
                            color: '#333333',
                            flex: 5,
                            wrap: true,
                          },
                        ],
                      },
                    ],
                  },
                  {
                    type: 'box',
                    layout: 'vertical',
                    cornerRadius: '12px',
                    paddingAll: '12px',
                    contents: [
                      {
                        type: 'text',
                        text: 'รายละเอียดนัดหมาย',
                        weight: 'bold',
                        size: 'md',
                        color: '#333333',
                      },
                      {
                        type: 'box',
                        layout: 'baseline',
                        margin: 'md',
                        contents: [
                          {
                            type: 'text',
                            text: 'วันที่',
                            size: 'md',
                            color: '#333333',
                            flex: 2,
                          },
                          {
                            type: 'text',
                            text: dayjs(result[0][index].appdate)
                              .locale('th')
                              .add(543, 'year')
                              .format('DD MMM YYYY'),
                            size: 'md',
                            color: '#333333',
                            flex: 5,
                            wrap: true,
                          },
                        ],
                      },
                      {
                        type: 'box',
                        layout: 'baseline',
                        margin: 'sm',
                        contents: [
                          {
                            type: 'text',
                            text: 'เวลา',
                            size: 'md',
                            color: '#333333',
                            flex: 2,
                          },
                          {
                            type: 'text',
                            text: result[0][index].appointment_time_text,
                            size: 'md',
                            color: '#333333',
                            flex: 5,
                            wrap: true,
                          },
                        ],
                      },
                      {
                        type: 'box',
                        layout: 'baseline',
                        margin: 'sm',
                        contents: [
                          {
                            type: 'text',
                            text: 'แพทย์',
                            size: 'md',
                            color: '#333333',
                            flex: 2,
                          },
                          {
                            type: 'text',
                            text: result[0][index].doctorname,
                            size: 'md',
                            color: '#333333',
                            flex: 5,
                            wrap: true,
                          },
                        ],
                      },
                      {
                        type: 'box',
                        layout: 'baseline',
                        margin: 'sm',
                        contents: [
                          {
                            type: 'text',
                            text: 'คลินิก',
                            size: 'md',
                            color: '#333333',
                            flex: 2,
                          },
                          {
                            type: 'text',
                            text: result[0][index].department_name,
                            size: 'md',
                            color: '#333333',
                            flex: 5,
                            wrap: true,
                          },
                        ],
                      },
                    ],
                    backgroundColor: '#F7F1E1',
                  },
                ],
              },
              footer: {
                type: 'box',
                layout: 'vertical',
                paddingAll: '16px',
                spacing: 'sm',
                contents: [
                  // {
                  //   type: 'button',
                  //   height: 'sm',
                  //   action: {
                  //     type: 'postback',
                  //     label: 'ยืนยันการนัด',
                  //     data: 'action=confirm&apt=APT-001',
                  //   },
                  //   color: '#016835',
                  //   style: 'primary',
                  // },
                  {
                    type: 'button',
                    height: 'sm',
                    action: {
                      type: 'uri',
                      label: 'ดูรายละเอียด',
                      uri:
                        'https://hyggemedicalservice.com/vhbackend/contentview/line/appointment/?id=' +
                        result[0][index].id,
                    },
                    color: '#016835',
                  },
                  // {
                  //   type: 'text',
                  //   text: 'หมายเหตุ : โทรในเวลาราชการเท่านั้น',
                  //   margin: 'xl',
                  //   size: 'md',
                  // },
                ],
              },
            },
          },
        ],
        message_title: 'คุณมีนัดที่โรงพยาบาลราชบุรี',
        message_html:
          "<div style='width:360px;max-width:92vw;'><div style='background:#ffffff;border-radius:22px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.10);border:1px solid rgba(0,0,0,.04);'><div style='background:#0b6b3a;padding:18px 18px;display:flex;align-items:center;justify-content:space-between;gap:12px;'><div style='color:#ffffff;line-height:1.15;'><div style='font-size:20px;font-weight:800;'>แจ้งเตือนนัดหมาย</div><div style='font-size:18px;font-weight:800;'>โรงพยาบาลราชบุรี</div></div><div style='width:56px;height:56px;border-radius:999px;background:#ffffff;display:flex;align-items:center;justify-content:center;flex:0 0 auto;'><div style='width:48px;height:48px;border-radius:999px;border:2px solid #0b6b3a;display:flex;align-items:center;justify-content:center;color:#0b6b3a;font-weight:800;font-size:10px;text-align:center;line-height:1.1;'><img style='width:60px;height:60px' src='https://upload.wikimedia.org/wikipedia/commons/f/f9/%E0%B8%95%E0%B8%A3%E0%B8%B2%E0%B8%81%E0%B8%A3%E0%B8%B0%E0%B8%97%E0%B8%A3%E0%B8%A7%E0%B8%87%E0%B8%AA%E0%B8%B2%E0%B8%98%E0%B8%B2%E0%B8%A3%E0%B8%93%E0%B8%AA%E0%B8%B8%E0%B8%82%E0%B9%83%E0%B8%AB%E0%B8%A1%E0%B9%88.png' /></div></div></div><div style='padding:18px;'><div style='background:#dff2e6;border-radius:14px;padding:14px 14px;margin-bottom:14px;'><div style='font-size:16px;font-weight:800;color:#1f2937;margin-bottom:10px;'>ข้อมูลผู้รับบริการ</div><div style='display:flex;gap:10px;align-items:flex-start;margin-bottom:10px;'><div style='width:58px;color:#1f2937;font-weight:800;'>ชื่อ</div><div style='flex:1;color:#1f2937;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;'>" +
          result[0][index].ptfullname +
          "</div></div><div style='display:flex;gap:10px;align-items:flex-start;'><div style='width:58px;color:#1f2937;font-weight:800;'>HN</div><div style='flex:1;color:#1f2937;font-weight:700;'>" +
          result[0][index].hn +
          "</div></div></div><div style='background:#F7F1E1;border-radius:14px;padding:14px 14px;border:1px solid rgba(0,0,0,.06);'><div style='font-size:16px;font-weight:800;color:#1f2937;margin-bottom:10px;'>รายละเอียดนัดหมาย</div><div style='display:flex;gap:10px;align-items:flex-start;margin-bottom:10px;'><div style='width:64px;color:#4b5563;font-weight:800;'>วันที่</div><div style='flex:1;color:#111827;font-weight:700;'>" +
          dayjs(result[0][index].appdate)
            .locale('th')
            .add(543, 'year')
            .format('DD MMM YYYY') +
          "</div></div><div style='display:flex;gap:10px;align-items:flex-start;margin-bottom:10px;'><div style='width:64px;color:#4b5563;font-weight:800;'>เวลา</div><div style='flex:1;color:#111827;font-weight:700;'>กรุณามาก่อนเวลา 08:30</div></div><div style='display:flex;gap:10px;align-items:flex-start;margin-bottom:10px;'><div style='width:64px;color:#4b5563;font-weight:800;'>แพทย์</div><div style='flex:1;color:#111827;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;'>" +
          result[0][index].doctorname +
          "</div></div><div style='display:flex;gap:10px;align-items:flex-start;'><div style='width:64px;color:#4b5563;font-weight:800;'>คลินิก</div><div style='flex:1;color:#111827;font-weight:700;'>" +
          result[0][index].department_name +
          "</div></div></div><div style='padding:18px 0 6px;display:flex;justify-content:center;'><a href='https://hyggemedicalservice.com/vhbackend/contentview/line/appointment/?id=" +
          result[0][index].id +
          "'style='text-decoration:none;color:#0b6b3a;font-weight:900;font-size:18px;'>ดูรายละเอียด</a></div></div></div></div>",
        message_text: 'คุณมีนัดที่โรงพยาบาลราชบุรี',
        message_type: 'HPT',
      };

      const headers = {
        'Content-Type': 'application/json',
        'client-key': process.env.MOPH_CLIENT_KEY_PATIENT,
        'secret-key': process.env.MOPH_SECRET_KEY_PATIENT,
      };
      const data = await this.httpService
        .post('https://morpromt2c.moph.go.th/alert/v3.1/messages', body, {
          headers,
        })
        .toPromise();
      console.log(result[0][index].cid);
      console.log(data.data);
      await delay(2000);
    }
  }
}
