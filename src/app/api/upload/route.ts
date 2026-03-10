import { NextResponse } from 'next/server';

export async function POST(request: Request) {
    try {
        const formData = await request.formData();
        const file = formData.get('file') as File | null;

        if (!file) {
            return NextResponse.json({ error: 'No file provided' }, { status: 400 });
        }

        // In a real implementation we would save the file to Firebase Storage.
        // For MVP validation, we return a mocked docId.
        return NextResponse.json({ docId: '123', status: 'uploaded' });
    } catch (error) {
        return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
    }
}
