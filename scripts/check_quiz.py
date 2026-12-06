"""Проверка вопросов Академии: код из вопросов с out=True запускается, вывод сверяется с верным вариантом.
Запуск: node scripts/dump-quiz.mjs | python3 scripts/check_quiz.py
"""
import contextlib, io, json, sys, warnings
warnings.filterwarnings('ignore')
qs = json.load(sys.stdin)
bad = 0
ran = 0
for q in qs:
    if not q.get('out'):
        continue
    ran += 1
    buf = io.StringIO()
    try:
        with contextlib.redirect_stdout(buf):
            exec(q['code'], {'__name__': '__main__'})
        got = buf.getvalue().strip()
    except Exception as e:
        got = type(e).__name__
    want = q['opts'][q['ans']].strip()
    others = [o.strip() for i, o in enumerate(q['opts']) if i != q['ans']]
    if got != want and not (want.startswith('Ошибка') and got.endswith('Error')) and not (got.endswith('Error') and want == got):
        bad += 1
        print(f"✗ {q['id']}: ждали {want!r}, вывод {got!r}")
    elif got in others:
        bad += 1
        print(f"✗ {q['id']}: вывод совпал с неверным вариантом")
print(f'проверено {ran}, ошибок {bad}')
sys.exit(1 if bad else 0)
